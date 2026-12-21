/**
 * 콘텐츠 API. 모든 처리기는 이미 확인된 세션(소유자)과 설정을 받는다.
 * 저장소·브랜치·경로·파일 종류는 여기서 다시 확인하며, 클라이언트가 보낸 값을 그대로 믿지 않는다.
 *
 * Workers 무료 플랜 한도(요청당 외부 하위 요청 50개, CPU 10ms)에 맞춰
 * - 목록은 재귀 tree 한 번,
 * - frontmatter는 최대 40개씩, 파일 앞부분만 읽고 끊는다.
 * - 커밋은 Git Data API로 여러 파일을 한 번에(원자적으로) 기록하고, 브랜치는 fast-forward로만 옮긴다.
 */
import { ApiError, json, readJson, readText } from './http.js';
import { assertBranch } from './config.js';
import { GitHub, isSha } from './github.js';
import { publicUser } from './auth.js';
import { b64Prefix, gitBlobSha, seal, unseal, utf8 } from './crypto.js';
import {
  IMAGE_TYPES,
  SECTIONS,
  SERIES_FILE,
  assertReadableImage,
  assertReadableText,
  assertWritable,
  classify,
  isListed,
} from './paths.js';

export const LIMITS = Object.freeze({
  metaBatch: 40,
  maxChanges: 20,
  maxTextBytes: 1024 * 1024,
  maxJsonBody: 3 * 1024 * 1024,
  headBytes: 16 * 1024,
});

const P_RECEIPT = 'blob-receipt';
const RECEIPT_TTL = 24 * 60 * 60 * 1000;

export const github = (config, session, deps) =>
  new GitHub({ token: session.gt, repo: config.repo, fetch: deps.fetch, apiBase: deps.githubApi });

/** GET /api/session */
export function sessionInfo(config, session, deps) {
  return json({
    user: publicUser(session),
    expiresAt: new Date(session.exp).toISOString(),
    repo: config.repo,
    branches: config.branches.map((name) => ({
      name,
      production: name === config.productionBranch,
      default: name === config.defaultBranch,
    })),
    productionBranch: config.productionBranch,
    defaultBranch: config.defaultBranch,
    sections: SECTIONS,
    seriesFile: SERIES_FILE,
    limits: { ...LIMITS, maxImageBytes: config.maxImageBytes },
    mock: deps.mock === true,
  });
}

async function headAndTree(gh, branch) {
  const head = await gh.getBranchHead(branch);
  if (!head) {
    throw new ApiError(404, 'branch_not_found', `원격 저장소에 '${branch}' 브랜치가 없습니다. 아직 push하지 않았을 수 있습니다.`, {
      branch,
    });
  }
  const commit = await gh.getCommit(head);
  const tree = await gh.getTree(commit.treeSha);
  if (tree.truncated) {
    throw new ApiError(500, 'tree_truncated', '저장소 파일이 너무 많아 목록을 한 번에 읽지 못했습니다.');
  }
  return { head, treeSha: commit.treeSha, entries: tree.entries };
}

/** GET /api/tree?branch= — 세 영역의 파일 목록과 브랜치 끝 커밋 */
export async function tree(url, config, session, deps) {
  const branch = assertBranch(config, url.searchParams.get('branch'));
  const gh = github(config, session, deps);
  const { head, entries } = await headAndTree(gh, branch);

  const roots = Object.fromEntries(Object.entries(SECTIONS).map(([k, root]) => [k, false]));
  const files = [];
  let series = null;
  for (const e of entries) {
    if (e.type === 'tree') {
      for (const [k, root] of Object.entries(SECTIONS)) if (`${e.path}/` === root) roots[k] = true;
      continue;
    }
    if (e.type !== 'blob' || !isListed(e.path)) continue;
    if (e.path === SERIES_FILE) {
      series = { path: e.path, sha: e.sha };
      continue;
    }
    files.push({ path: e.path, sha: e.sha, size: e.size ?? 0 });
  }
  return json({
    branch,
    head,
    production: branch === config.productionBranch,
    roots,
    series,
    files,
  });
}

/** 스트림의 앞부분만 읽는다. frontmatter가 닫히면 바로 끊는다 */
async function readHead(res, limit) {
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let complete = true;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
    const fmClosed = /^﻿?---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(\r?\n|$)/.test(text);
    const noFm = text.length >= 4 && !/^﻿?---/.test(text);
    if (text.length >= limit || fmClosed || noFm) {
      complete = false;
      await reader.cancel().catch(() => {});
      break;
    }
  }
  text += decoder.decode();
  return { text: text.slice(0, limit), complete: complete && text.length <= limit };
}

/** POST /api/meta {branch, ref, paths[]} — 글 목록용 frontmatter(파일 앞부분) */
export async function meta(request, config, session, deps) {
  const body = await readJson(request, 64 * 1024);
  const branch = assertBranch(config, body.branch);
  const ref = isSha(body.ref) ? body.ref : branch;
  const paths = Array.isArray(body.paths) ? body.paths : [];
  if (paths.length === 0 || paths.length > LIMITS.metaBatch) {
    throw new ApiError(400, 'bad_request', `한 번에 1~${LIMITS.metaBatch}개 파일만 요청할 수 있습니다.`);
  }
  for (const p of paths) assertReadableText(p);
  if (new Set(paths).size !== paths.length) throw new ApiError(400, 'bad_request', '같은 파일을 두 번 요청했습니다.');

  const gh = github(config, session, deps);
  const items = await Promise.all(
    paths.map(async (path) => {
      try {
        const res = await gh.getRaw(path, ref);
        const { text, complete } = await readHead(res, LIMITS.headBytes);
        return { path, head: text, complete };
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) return { path, error: 'not_found' };
        if (e instanceof ApiError && (e.code === 'github_unauthorized' || e.code === 'rate_limited')) throw e;
        return { path, error: e instanceof ApiError ? e.code : 'failed' };
      }
    })
  );
  return json({ branch, ref, items });
}

/** GET /api/file?branch=&path= — 텍스트 파일 전체 (base64 그대로 넘겨 Worker CPU를 아낀다) */
export async function file(url, config, session, deps) {
  const branch = assertBranch(config, url.searchParams.get('branch'));
  const path = url.searchParams.get('path') || '';
  assertReadableText(path);
  const gh = github(config, session, deps);
  const data = await gh.getContent(path, branch);
  if (Array.isArray(data) || data?.type !== 'file') throw new ApiError(400, 'not_file', '파일이 아니라 폴더입니다.', { path });
  if (data.size > LIMITS.maxTextBytes || data.encoding !== 'base64') {
    throw new ApiError(413, 'too_large', '1MB보다 큰 파일은 관리자 화면에서 열 수 없습니다.', { path });
  }
  return json({ branch, path, sha: data.sha, size: data.size, encoding: 'base64', content: data.content });
}

/** GET /api/raw?branch=&path= — 미리보기용 그림 원본 */
export async function raw(url, config, session, deps) {
  const branch = assertBranch(config, url.searchParams.get('branch'));
  const path = url.searchParams.get('path') || '';
  const c = assertReadableImage(path);
  const gh = github(config, session, deps);
  const res = await gh.getRaw(path, branch);
  return new Response(res.body, {
    status: 200,
    headers: {
      'Content-Type': c.mime,
      'Cache-Control': 'private, max-age=300',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      'Content-Disposition': 'inline',
    },
  });
}

/** 파일 앞 바이트로 실제 그림 형식 판별 (확장자만 믿지 않음) */
export function sniffImage(bytes) {
  const b = bytes;
  const at = (i, arr) => arr.every((v, k) => b[i + k] === v);
  if (at(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  if (at(0, [0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (at(0, [0x47, 0x49, 0x46, 0x38]) && (b[4] === 0x37 || b[4] === 0x39) && b[5] === 0x61) return 'image/gif';
  if (at(0, [0x52, 0x49, 0x46, 0x46]) && at(8, [0x57, 0x45, 0x42, 0x50])) return 'image/webp';
  if (at(4, [0x66, 0x74, 0x79, 0x70])) {
    const brand = String.fromCharCode(b[8], b[9], b[10], b[11]);
    if (brand === 'avif' || brand === 'avis') return 'image/avif';
  }
  return null;
}

/**
 * POST /api/blob — 본문은 그림 파일의 표준 base64 문자열(text/plain).
 * GitHub에 blob만 만들고(어느 커밋에도 아직 안 들어감) 서명된 영수증을 돌려준다.
 * 커밋할 때 이 영수증이 있어야 그림 경로에 넣을 수 있다.
 */
export async function blob(request, config, session, deps) {
  const type = (request.headers.get('Content-Type') || '').toLowerCase();
  if (!type.startsWith('text/plain')) throw new ApiError(415, 'unsupported_media_type', '그림은 base64 텍스트로 보내야 합니다.');
  const maxB64 = Math.ceil(config.maxImageBytes / 3) * 4 + 4;
  const b64 = (await readText(request, maxB64)).trim();
  if (b64.length < 16 || b64.length % 4 !== 0) throw new ApiError(400, 'bad_image', '그림 데이터(base64) 형식이 틀렸습니다.');
  // 본문을 그대로 JSON 문자열 안에 넣으므로 따옴표·역슬래시·줄바꿈이 없어야 한다 (전체 정규식 검사보다 훨씬 가벼움)
  if (b64.includes('"') || b64.includes('\\') || b64.includes('\n') || b64.includes('\r')) {
    throw new ApiError(400, 'bad_image', '그림 데이터(base64) 형식이 틀렸습니다.');
  }
  const padding = b64.endsWith('==') ? 2 : b64.endsWith('=') ? 1 : 0;
  const size = (b64.length / 4) * 3 - padding;
  if (size > config.maxImageBytes) {
    throw new ApiError(413, 'too_large', `그림은 ${Math.round(config.maxImageBytes / 1024 / 1024)}MB 이하만 올릴 수 있습니다.`);
  }
  let mime;
  try {
    mime = sniffImage(b64Prefix(b64, 24));
  } catch {
    mime = null;
  }
  if (!mime) throw new ApiError(415, 'not_image', 'PNG·JPEG·GIF·WebP·AVIF 그림만 올릴 수 있습니다.');

  const gh = github(config, session, deps);
  const sha = await gh.createBlobBase64(b64);
  const receipt = await seal(config.sessionSecret, P_RECEIPT, {
    sha,
    mime,
    size,
    uid: session.uid,
    repo: config.repo,
    exp: Date.now() + RECEIPT_TTL,
  });
  return json({ sha, mime, size, receipt });
}

function cleanMessage(raw, fallback) {
  const msg = String(raw ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .replace(/\r\n?/g, '\n')
    .trim()
    .slice(0, 500);
  return msg || fallback;
}

const extMatches = (ext, mime) => IMAGE_TYPES[ext] === mime;

/**
 * 변경 목록 검증
 *  { path, op: 'put', content: string, expectedSha: string|null }   글·폴더 정보 (텍스트)
 *  { path, op: 'put', receipt: string, expectedSha: string|null }   그림 (업로드 영수증)
 *  { path, op: 'delete', expectedSha: string }
 * expectedSha: 새 파일이면 null, 고치거나 지울 때는 불러온 시점의 blob sha (충돌 감지)
 */
async function validateChanges(rawChanges, config, session) {
  if (!Array.isArray(rawChanges) || rawChanges.length === 0 || rawChanges.length > LIMITS.maxChanges) {
    throw new ApiError(400, 'bad_request', `변경은 한 번에 1~${LIMITS.maxChanges}개입니다.`);
  }
  const seen = new Set();
  const out = [];
  for (const ch of rawChanges) {
    if (!ch || typeof ch !== 'object') throw new ApiError(400, 'bad_change', '변경 항목 형식이 틀렸습니다.');
    const { path, op } = ch;
    if (op !== 'put' && op !== 'delete') throw new ApiError(400, 'bad_change', 'op는 put 또는 delete입니다.', { path });
    const expectedSha = ch.expectedSha ?? null;
    if (expectedSha !== null && !isSha(expectedSha)) throw new ApiError(400, 'bad_change', 'expectedSha 형식이 틀렸습니다.', { path });
    if (op === 'delete' && expectedSha === null) {
      throw new ApiError(400, 'bad_change', '지울 파일의 현재 sha가 필요합니다.', { path });
    }
    const payload = op === 'put' ? (typeof ch.content === 'string' ? 'text' : typeof ch.receipt === 'string' ? 'blob' : null) : null;
    if (op === 'put' && !payload) throw new ApiError(400, 'bad_change', '저장할 내용이 없습니다.', { path });
    const c = assertWritable(path, op, payload);
    if (seen.has(path)) throw new ApiError(400, 'bad_change', '같은 파일이 두 번 들어 있습니다.', { path });
    seen.add(path);

    const item = { path, op, expectedSha, kind: c.kind };
    if (op === 'put' && payload === 'text') {
      if (c.ext === '.mdx' && expectedSha === null) {
        throw new ApiError(403, 'mdx_create_forbidden', '새 MDX 파일은 관리자 화면에서 만들 수 없습니다 (코드 실행 위험). .md로 만드세요.', { path });
      }
      const bytes = utf8(ch.content);
      if (bytes.length > LIMITS.maxTextBytes) throw new ApiError(413, 'too_large', '글 파일은 1MB 이하여야 합니다.', { path });
      if (c.kind === 'meta') {
        try {
          const v = JSON.parse(ch.content);
          if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('x');
        } catch {
          throw new ApiError(422, 'bad_json_file', '폴더 정보 파일은 JSON 객체여야 합니다.', { path });
        }
      }
      item.content = ch.content;
      item.newSha = await gitBlobSha(bytes);
    }
    if (op === 'put' && payload === 'blob') {
      const r = await unseal(config.sessionSecret, P_RECEIPT, ch.receipt);
      if (!r || r.uid !== session.uid || r.repo !== config.repo || !isSha(r.sha)) {
        throw new ApiError(400, 'bad_receipt', '그림 업로드 영수증이 만료되었거나 올바르지 않습니다. 그림을 다시 올리세요.', { path });
      }
      if (!extMatches(c.ext, r.mime)) {
        throw new ApiError(400, 'ext_mismatch', `파일 확장자가 실제 형식(${r.mime})과 다릅니다.`, { path });
      }
      item.blob = r.sha;
      item.newSha = r.sha;
    }
    out.push(item);
  }
  return out;
}

function findConflicts(changes, entries) {
  const blobs = new Map();
  const dirs = new Set();
  for (const e of entries) {
    if (e.type === 'blob') blobs.set(e.path, e);
    else if (e.type === 'tree') dirs.add(e.path);
  }
  const conflicts = [];
  for (const c of changes) {
    const cur = blobs.get(c.path);
    if (dirs.has(c.path)) {
      conflicts.push({ path: c.path, reason: 'is_folder' });
      continue;
    }
    if (c.op === 'put' && c.expectedSha === null) {
      if (cur) conflicts.push({ path: c.path, reason: 'exists', currentSha: cur.sha });
      const parts = c.path.split('/');
      for (let i = 1; i < parts.length; i++) {
        const prefix = parts.slice(0, i).join('/');
        if (blobs.has(prefix)) conflicts.push({ path: c.path, reason: 'parent_is_file', parent: prefix });
      }
    } else if (!cur) {
      conflicts.push({ path: c.path, reason: 'deleted' });
    } else if (cur.sha !== c.expectedSha) {
      conflicts.push({ path: c.path, reason: 'modified', currentSha: cur.sha });
    }
  }
  return { conflicts, blobs };
}

/** POST /api/commit {branch, message, confirmProduction, changes[]} */
export async function commit(request, config, session, deps) {
  const body = await readJson(request, LIMITS.maxJsonBody);
  const branch = assertBranch(config, body.branch);
  if (branch === config.productionBranch && body.confirmProduction !== true) {
    throw new ApiError(428, 'production_confirm_required', `운영 브랜치(${branch})에 쓰려면 화면에서 한 번 더 확인해야 합니다.`);
  }
  const changes = await validateChanges(body.changes, config, session);
  const message = cleanMessage(body.message, `Update content via admin (${changes.length} file${changes.length > 1 ? 's' : ''})`);
  const gh = github(config, session, deps);

  for (let attempt = 0; attempt < 3; attempt++) {
    const { head, treeSha, entries } = await headAndTree(gh, branch);
    const { conflicts, blobs } = findConflicts(changes, entries);
    if (conflicts.length) {
      throw new ApiError(409, 'conflict', '그 사이 GitHub의 파일이 바뀌었습니다. 최신 내용을 확인한 뒤 다시 저장하세요.', { conflicts, head });
    }
    // 내용이 그대로인 변경은 빼고, 전부 그대로면 커밋하지 않는다
    const effective = changes.filter((c) => c.op === 'delete' || blobs.get(c.path)?.sha !== c.newSha);
    if (effective.length === 0) {
      return json({ noop: true, branch, head, files: Object.fromEntries(changes.map((c) => [c.path, c.newSha])) });
    }
    const treeEntries = effective.map((c) => {
      const mode = blobs.get(c.path)?.mode === '100755' ? '100755' : '100644';
      if (c.op === 'delete') return { path: c.path, mode, type: 'blob', sha: null };
      if (c.blob) return { path: c.path, mode, type: 'blob', sha: c.blob };
      return { path: c.path, mode, type: 'blob', content: c.content };
    });
    const newTree = await gh.createTree(treeSha, treeEntries);
    const created = await gh.createCommit(message, newTree, [head]);
    if (await gh.updateBranch(branch, created.sha)) {
      return json({
        branch,
        head: created.sha,
        commit: created,
        production: branch === config.productionBranch,
        files: Object.fromEntries(changes.map((c) => [c.path, c.op === 'delete' ? null : c.newSha])),
      });
    }
    // 그 사이 다른 커밋이 들어왔다 → 새 끝에서 다시 확인 (같은 파일이 바뀌었으면 위에서 충돌로 멈춘다)
  }
  throw new ApiError(409, 'branch_moved', '브랜치가 계속 바뀌고 있어 저장하지 못했습니다. 잠시 뒤 다시 시도하세요.');
}

export { classify };
