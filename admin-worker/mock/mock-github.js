/**
 * 메모리 안의 가짜 GitHub — 테스트와 로컬 모의 서버 전용 (Node에서만 사용, Worker 번들에 들어가지 않음).
 *
 * Worker가 쓰는 REST 일부(ref·commit·tree·contents·blob 생성·tree 생성·commit 생성·ref 갱신, /user,
 * OAuth 토큰 교환·폐기)를 Git과 같은 방식(sha1 내용 주소)으로 흉내 낸다.
 * github.com / api.github.com 이외의 주소로 요청하면 예외를 던져, 실수로 실제 네트워크에 나가지 않게 한다.
 */
import { createHash, randomBytes } from 'node:crypto';

const sha1 = (buf) => createHash('sha1').update(buf).digest('hex');
const b64 = (buf) => Buffer.from(buf).toString('base64');

export const OWNER = Object.freeze({ id: 61738655, login: 'jihunmoon04', avatar_url: 'https://avatars.githubusercontent.com/u/61738655?v=4' });
export const INTRUDER = Object.freeze({ id: 4242, login: 'someone-else', avatar_url: 'https://avatars.githubusercontent.com/u/4242?v=4' });

export function createMockGitHub({
  repo = 'jihunmoon04/jihunmoon04.github.io',
  clientId = 'mock-client-id',
  clientSecret = 'mock-client-secret',
  users = { owner: OWNER, intruder: INTRUDER },
  scope = 'public_repo',
} = {}) {
  const blobs = new Map(); // sha -> Buffer
  const trees = new Map(); // sha -> [{ name, mode, type, sha }]
  const commits = new Map(); // sha -> { tree, parents, message }
  const refs = new Map(); // branch -> commit sha
  const tokens = new Map(); // token -> user
  const codes = new Map(); // code -> { user, challenge }
  const failures = []; // 주입한 실패 { method, test(path), status, headers, body, times }
  const requests = []; // { method, host, path }
  const hooks = { beforeRefUpdate: null };

  /* ------------------------------------------------ Git 객체 */
  function putBlob(buf) {
    const data = Buffer.isBuffer(buf) ? buf : Buffer.from(buf);
    const sha = sha1(Buffer.concat([Buffer.from(`blob ${data.length}\0`), data]));
    blobs.set(sha, data);
    return sha;
  }

  function putTree(entries) {
    const sorted = [...entries].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    const sha = sha1(`tree\n${sorted.map((e) => `${e.mode} ${e.type} ${e.sha}\t${e.name}`).join('\n')}`);
    trees.set(sha, sorted);
    return sha;
  }

  /** {경로: 내용} → 루트 tree sha */
  function treeFromFiles(files) {
    const root = { dirs: new Map(), files: new Map() };
    for (const [path, content] of Object.entries(files)) {
      const parts = path.split('/');
      let node = root;
      for (const p of parts.slice(0, -1)) {
        if (!node.dirs.has(p)) node.dirs.set(p, { dirs: new Map(), files: new Map() });
        node = node.dirs.get(p);
      }
      node.files.set(parts.at(-1), putBlob(content));
    }
    const write = (node) =>
      putTree([
        ...[...node.files].map(([name, sha]) => ({ name, mode: '100644', type: 'blob', sha })),
        ...[...node.dirs].map(([name, child]) => ({ name, mode: '040000', type: 'tree', sha: write(child) })),
      ]);
    return write(root);
  }

  function flatten(treeSha, prefix = '') {
    const out = [];
    for (const e of trees.get(treeSha) ?? []) {
      const path = prefix ? `${prefix}/${e.name}` : e.name;
      if (e.type === 'tree') {
        out.push({ path, mode: e.mode, type: 'tree', sha: e.sha });
        out.push(...flatten(e.sha, path));
      } else {
        out.push({ path, mode: e.mode, type: 'blob', sha: e.sha, size: blobs.get(e.sha)?.length ?? 0 });
      }
    }
    return out;
  }

  function putCommit(tree, parents, message) {
    const sha = sha1(`commit\n${tree}\n${parents.join(',')}\n${message}\n${randomBytes(8).toString('hex')}`);
    commits.set(sha, { tree, parents, message });
    return sha;
  }

  /** base 트리에 변경을 적용한 새 트리 (GitHub의 base_tree 동작) */
  function applyTree(baseSha, entries) {
    const files = new Map();
    for (const e of flatten(baseSha)) if (e.type === 'blob') files.set(e.path, { sha: e.sha, mode: e.mode });
    for (const e of entries) {
      if (e.sha === null) {
        if (!files.has(e.path)) throw httpError(422, 'GitRPC::BadObjectState');
        files.delete(e.path);
      } else if (typeof e.content === 'string') {
        files.set(e.path, { sha: putBlob(Buffer.from(e.content, 'utf8')), mode: e.mode || '100644' });
      } else {
        if (!blobs.has(e.sha)) throw httpError(422, 'Invalid tree info');
        files.set(e.path, { sha: e.sha, mode: e.mode || '100644' });
      }
    }
    const root = { dirs: new Map(), files: new Map() };
    for (const [path, f] of files) {
      const parts = path.split('/');
      let node = root;
      for (const p of parts.slice(0, -1)) {
        if (node.files.has(p)) throw httpError(422, 'Tree path conflict');
        if (!node.dirs.has(p)) node.dirs.set(p, { dirs: new Map(), files: new Map() });
        node = node.dirs.get(p);
      }
      if (node.dirs.has(parts.at(-1))) throw httpError(422, 'Tree path conflict');
      node.files.set(parts.at(-1), f);
    }
    const write = (node) =>
      putTree([
        ...[...node.files].map(([name, f]) => ({ name, mode: f.mode, type: 'blob', sha: f.sha })),
        ...[...node.dirs].map(([name, child]) => ({ name, mode: '040000', type: 'tree', sha: write(child) })),
      ]);
    return write(root);
  }

  function isAncestor(ancestor, sha) {
    const stack = [sha];
    const seen = new Set();
    while (stack.length) {
      const s = stack.pop();
      if (s === ancestor) return true;
      if (seen.has(s)) continue;
      seen.add(s);
      stack.push(...(commits.get(s)?.parents ?? []));
    }
    return false;
  }

  function resolveRef(ref) {
    if (refs.has(ref)) return refs.get(ref);
    if (commits.has(ref)) return ref;
    return null;
  }

  function fileAt(commitSha, path) {
    const c = commits.get(commitSha);
    if (!c) return null;
    let treeSha = c.tree;
    const parts = path.split('/');
    for (let i = 0; i < parts.length; i++) {
      const e = (trees.get(treeSha) ?? []).find((x) => x.name === parts[i]);
      if (!e) return null;
      if (i === parts.length - 1) return e;
      if (e.type !== 'tree') return null;
      treeSha = e.sha;
    }
    return null;
  }

  /* ------------------------------------------------ HTTP 흉내 */
  function httpError(status, message) {
    const err = new Error(message);
    err.status = status;
    return err;
  }
  const res = (status, body, headers = {}) =>
    new Response(body === undefined ? null : typeof body === 'string' || body instanceof Uint8Array ? body : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
    });

  function authUser(request) {
    const m = /^(?:Bearer|token) (.+)$/.exec(request.headers.get('Authorization') || '');
    return m ? tokens.get(m[1]) ?? null : null;
  }

  async function handle(request) {
    const url = new URL(request.url);
    const method = request.method;
    requests.push({ method, host: url.host, path: url.pathname + url.search });

    for (let i = 0; i < failures.length; i++) {
      const f = failures[i];
      if ((f.method === '*' || f.method === method) && f.test(url.pathname, url)) {
        if (--f.times <= 0) failures.splice(i, 1);
        return res(f.status, f.body ?? { message: 'injected failure' }, f.headers ?? {});
      }
    }

    if (url.host === 'github.com') {
      if (url.pathname === '/login/oauth/access_token' && method === 'POST') {
        const body = await request.json();
        if (body.client_id !== clientId || body.client_secret !== clientSecret) return res(200, { error: 'incorrect_client_credentials' });
        const entry = codes.get(body.code);
        codes.delete(body.code);
        if (!entry) return res(200, { error: 'bad_verification_code' });
        if (entry.challenge) {
          const expected = createHash('sha256').update(String(body.code_verifier || '')).digest('base64url');
          if (expected !== entry.challenge) return res(200, { error: 'bad_verification_code', error_description: 'PKCE' });
        }
        const token = `gho_mock_${randomBytes(12).toString('hex')}`;
        tokens.set(token, entry.user);
        return res(200, { access_token: token, token_type: 'bearer', scope: entry.scope ?? scope });
      }
      return res(404, { message: 'Not Found' });
    }

    if (url.host !== 'api.github.com') throw new Error(`mock-github: 예상하지 못한 외부 요청 ${method} ${url.href}`);

    // OAuth 토큰 폐기 (client 인증)
    const revoke = /^\/applications\/([^/]+)\/token$/.exec(url.pathname);
    if (revoke && method === 'DELETE') {
      const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
      if (request.headers.get('Authorization') !== `Basic ${basic}` || decodeURIComponent(revoke[1]) !== clientId) {
        return res(404, { message: 'Not Found' });
      }
      const body = await request.json();
      if (!tokens.delete(body.access_token)) return res(404, { message: 'Not Found' });
      return res(204);
    }

    const user = authUser(request);
    if (!user) return res(401, { message: 'Bad credentials' });

    if (url.pathname === '/user' && method === 'GET') return res(200, user);

    const prefix = `/repos/${repo}/`;
    if (!url.pathname.startsWith(prefix)) return res(404, { message: 'Not Found' });
    const rest = url.pathname.slice(prefix.length);
    const decodePath = (p) => p.split('/').map(decodeURIComponent).join('/');

    try {
      let m;
      if ((m = /^git\/ref\/heads\/(.+)$/.exec(rest)) && method === 'GET') {
        const branch = decodePath(m[1]);
        const sha = refs.get(branch);
        if (!sha) return res(404, { message: 'Not Found' });
        return res(200, { ref: `refs/heads/${branch}`, object: { type: 'commit', sha } });
      }
      if ((m = /^git\/commits\/([0-9a-f]{40})$/.exec(rest)) && method === 'GET') {
        const c = commits.get(m[1]);
        if (!c) return res(404, { message: 'Not Found' });
        return res(200, { sha: m[1], tree: { sha: c.tree }, parents: c.parents.map((sha) => ({ sha })), message: c.message });
      }
      if ((m = /^git\/trees\/([0-9a-f]{40})$/.exec(rest)) && method === 'GET') {
        if (!trees.has(m[1])) return res(404, { message: 'Not Found' });
        const recursive = url.searchParams.get('recursive');
        const tree = recursive
          ? flatten(m[1])
          : trees.get(m[1]).map((e) => ({ path: e.name, mode: e.mode, type: e.type, sha: e.sha }));
        return res(200, { sha: m[1], tree, truncated: false });
      }
      if ((m = /^contents\/(.+)$/.exec(rest)) && method === 'GET') {
        const path = decodePath(m[1]);
        const ref = url.searchParams.get('ref') || 'main';
        const commitSha = resolveRef(ref);
        if (!commitSha) return res(404, { message: 'No commit found for the ref' });
        const e = fileAt(commitSha, path);
        if (!e) return res(404, { message: 'Not Found' });
        if (e.type === 'tree') return res(200, (trees.get(e.sha) ?? []).map((x) => ({ name: x.name, type: x.type === 'tree' ? 'dir' : 'file' })));
        const data = blobs.get(e.sha);
        const accept = request.headers.get('Accept') || '';
        if (accept.includes('raw')) return new Response(data, { status: 200, headers: { 'Content-Type': 'application/octet-stream', ETag: `"${e.sha}"` } });
        const tooBig = data.length > 1024 * 1024;
        return res(200, {
          type: 'file',
          path,
          sha: e.sha,
          size: data.length,
          encoding: tooBig ? 'none' : 'base64',
          content: tooBig ? '' : b64(data).replace(/(.{60})/g, '$1\n'),
        });
      }
      if (rest === 'git/blobs' && method === 'POST') {
        const body = await request.json();
        if (body.encoding !== 'base64' || typeof body.content !== 'string' || !/^[A-Za-z0-9+/]*={0,2}$/.test(body.content)) {
          return res(422, { message: 'Invalid request' });
        }
        const sha = putBlob(Buffer.from(body.content, 'base64'));
        return res(201, { sha, url: `https://api.github.com/repos/${repo}/git/blobs/${sha}` });
      }
      if (rest === 'git/trees' && method === 'POST') {
        const body = await request.json();
        if (!trees.has(body.base_tree)) return res(422, { message: 'Invalid base_tree' });
        return res(201, { sha: applyTree(body.base_tree, body.tree) });
      }
      if (rest === 'git/commits' && method === 'POST') {
        const body = await request.json();
        if (!trees.has(body.tree) || !body.parents.every((p) => commits.has(p))) return res(422, { message: 'Invalid commit' });
        const sha = putCommit(body.tree, body.parents, body.message);
        return res(201, { sha, html_url: `https://github.com/${repo}/commit/${sha}`, tree: { sha: body.tree } });
      }
      if ((m = /^git\/refs\/heads\/(.+)$/.exec(rest)) && method === 'PATCH') {
        const branch = decodePath(m[1]);
        const body = await request.json();
        if (hooks.beforeRefUpdate) await hooks.beforeRefUpdate(branch);
        const cur = refs.get(branch);
        if (!cur) return res(422, { message: 'Reference does not exist' });
        if (!commits.has(body.sha)) return res(422, { message: 'Object does not exist' });
        if (!body.force && !isAncestor(cur, body.sha)) return res(422, { message: 'Update is not a fast forward' });
        refs.set(branch, body.sha);
        return res(200, { ref: `refs/heads/${branch}`, object: { type: 'commit', sha: body.sha } });
      }
    } catch (e) {
      if (e.status) return res(e.status, { message: e.message });
      throw e;
    }
    return res(404, { message: 'Not Found' });
  }

  /* ------------------------------------------------ 테스트·모의 서버용 조작 */
  return {
    repo,
    clientId,
    clientSecret,
    fetch: async (input, init) => handle(input instanceof Request && !init ? input : new Request(input, init)),
    /** 브랜치를 {경로: 내용}으로 만든다 */
    seedBranch(branch, files, message = 'seed') {
      const sha = putCommit(treeFromFiles(files), [], message);
      refs.set(branch, sha);
      return sha;
    },
    /** 다른 사람이 push한 것처럼 브랜치에 커밋을 하나 더한다. 값이 null이면 삭제 */
    externalCommit(branch, changes, message = 'external change') {
      const head = refs.get(branch);
      const tree = applyTree(
        commits.get(head).tree,
        Object.entries(changes).map(([path, content]) => (content === null ? { path, sha: null } : { path, content: String(content) }))
      );
      const sha = putCommit(tree, [head], message);
      refs.set(branch, sha);
      return sha;
    },
    readFile(branch, path) {
      const e = fileAt(refs.get(branch), path);
      return e && e.type === 'blob' ? blobs.get(e.sha) : undefined;
    },
    listFiles(branch) {
      return flatten(commits.get(refs.get(branch)).tree).filter((e) => e.type === 'blob').map((e) => e.path);
    },
    head: (branch) => refs.get(branch),
    commitMessage: (sha) => commits.get(sha)?.message,
    commitParents: (sha) => commits.get(sha)?.parents ?? [],
    /** OAuth 승인 화면에서 사용자가 승인한 것처럼 코드 발급 */
    authorize(userKey = 'owner', { challenge, scope: grant } = {}) {
      const code = `mockcode_${randomBytes(10).toString('hex')}`;
      codes.set(code, { user: users[userKey], challenge, scope: grant });
      return code;
    },
    hasToken: (token) => tokens.has(token),
    tokenCount: () => tokens.size,
    failNext(method, test, status, { headers, body, times = 1 } = {}) {
      failures.push({ method, test: typeof test === 'function' ? test : (p) => test.test(p), status, headers, body, times });
    },
    hooks,
    requests,
  };
}
