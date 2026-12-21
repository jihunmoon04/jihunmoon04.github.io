/**
 * GitHub REST 호출. 저장소는 설정값으로 고정되고, 요청 주소의 경로 조각은 모두 인코딩한다.
 * GitHub 토큰은 이 모듈 밖(응답·로그)으로 나가지 않는다.
 */
import { ApiError } from './http.js';

export const GITHUB_API = 'https://api.github.com';
export const GITHUB_WEB = 'https://github.com';
const UA = 'jihun-admin-worker';
const API_VERSION = '2022-11-28';

const encPath = (p) => p.split('/').map(encodeURIComponent).join('/');
const SHA_RE = /^[0-9a-f]{40}$/;
export const isSha = (s) => typeof s === 'string' && SHA_RE.test(s);

function rateLimited(res) {
  return res.headers.get('x-ratelimit-remaining') === '0' || res.headers.has('retry-after');
}

async function mapError(res) {
  let message = '';
  try {
    const body = await res.json();
    message = typeof body?.message === 'string' ? body.message.slice(0, 200) : '';
  } catch {
    /* 본문 없음 */
  }
  const s = res.status;
  if (s === 401) {
    return new ApiError(401, 'github_unauthorized', 'GitHub 인증이 만료되었거나 취소되었습니다. 다시 로그인하세요.');
  }
  if ((s === 403 || s === 429) && rateLimited(res)) {
    const reset = Number(res.headers.get('x-ratelimit-reset')) || null;
    return new ApiError(429, 'rate_limited', 'GitHub API 사용 한도에 걸렸습니다. 잠시 뒤 다시 시도하세요.', {
      resetAt: reset ? new Date(reset * 1000).toISOString() : null,
    });
  }
  if (s === 403) {
    return new ApiError(403, 'github_forbidden', 'GitHub가 요청을 거부했습니다. OAuth 권한(scope)이나 저장소 접근 권한을 확인하세요.', {
      github: message,
    });
  }
  if (s === 404) return new ApiError(404, 'not_found', '파일이나 브랜치를 찾지 못했습니다.');
  if (s === 409) return new ApiError(409, 'github_conflict', 'GitHub에서 충돌이 났습니다. 다시 불러온 뒤 시도하세요.', { github: message });
  if (s === 422) return new ApiError(422, 'github_unprocessable', 'GitHub가 변경 내용을 받아들이지 않았습니다.', { github: message });
  if (s >= 500) return new ApiError(502, 'github_unavailable', 'GitHub 서버가 응답하지 않습니다. 잠시 뒤 다시 시도하세요.');
  return new ApiError(502, 'github_error', `GitHub 요청이 실패했습니다 (${s}).`, { github: message });
}

export class GitHub {
  /**
   * @param {{ token: string, repo: string, fetch: typeof fetch, apiBase?: string }} opts
   */
  constructor({ token, repo, fetch, apiBase = GITHUB_API }) {
    this.token = token;
    this.repo = repo;
    this.fetchImpl = fetch;
    this.apiBase = apiBase;
  }

  async send(method, path, { body, accept = 'application/vnd.github+json', rawBody } = {}) {
    const headers = {
      Authorization: `Bearer ${this.token}`,
      Accept: accept,
      'User-Agent': UA,
      'X-GitHub-Api-Version': API_VERSION,
    };
    let payload;
    if (rawBody !== undefined) {
      headers['Content-Type'] = 'application/json';
      payload = rawBody;
    } else if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }
    let res;
    try {
      res = await this.fetchImpl(`${this.apiBase}${path}`, { method, headers, body: payload });
    } catch {
      throw new ApiError(502, 'github_network', 'GitHub에 연결하지 못했습니다. 잠시 뒤 다시 시도하세요.');
    }
    return res;
  }

  async call(method, path, opts) {
    const res = await this.send(method, path, opts);
    if (!res.ok) throw await mapError(res);
    if (res.status === 204) return null;
    return res.json();
  }

  repoPath(rest) {
    return `/repos/${this.repo}${rest}`;
  }

  async getUser() {
    return this.call('GET', '/user');
  }

  /** 브랜치 끝 커밋 sha. 브랜치가 없으면 null */
  async getBranchHead(branch) {
    const res = await this.send('GET', this.repoPath(`/git/ref/heads/${encPath(branch)}`));
    if (res.status === 404) return null;
    if (!res.ok) throw await mapError(res);
    const data = await res.json();
    if (Array.isArray(data) || data?.object?.type !== 'commit' || !isSha(data.object.sha)) return null;
    return data.object.sha;
  }

  async getCommit(sha) {
    const c = await this.call('GET', this.repoPath(`/git/commits/${sha}`));
    return { sha: c.sha, treeSha: c.tree.sha };
  }

  /** 전체 파일 목록 (재귀) */
  async getTree(treeSha) {
    const t = await this.call('GET', this.repoPath(`/git/trees/${treeSha}?recursive=1`));
    return { entries: t.tree ?? [], truncated: !!t.truncated };
  }

  /** contents API (JSON, base64 본문) */
  async getContent(path, ref) {
    return this.call('GET', this.repoPath(`/contents/${encPath(path)}?ref=${encodeURIComponent(ref)}`));
  }

  /** contents API 원본 바이트 — 응답 객체를 그대로 돌려줌 (호출한 쪽이 스트림을 읽거나 넘긴다) */
  async getRaw(path, ref) {
    const res = await this.send('GET', this.repoPath(`/contents/${encPath(path)}?ref=${encodeURIComponent(ref)}`), {
      accept: 'application/vnd.github.raw',
    });
    if (!res.ok) throw await mapError(res);
    return res;
  }

  /**
   * base64 문자열로 blob 생성. 큰 문자열을 JSON.stringify 하지 않도록 본문을 직접 이어 붙인다
   * (호출 전에 따옴표·역슬래시가 없음을 확인할 것).
   */
  async createBlobBase64(b64) {
    const data = await this.call('POST', this.repoPath('/git/blobs'), {
      rawBody: `{"encoding":"base64","content":"${b64}"}`,
    });
    return data.sha;
  }

  async createTree(baseTree, entries) {
    const data = await this.call('POST', this.repoPath('/git/trees'), { body: { base_tree: baseTree, tree: entries } });
    return data.sha;
  }

  async createCommit(message, tree, parents) {
    const data = await this.call('POST', this.repoPath('/git/commits'), { body: { message, tree, parents } });
    return { sha: data.sha, url: data.html_url || `https://github.com/${this.repo}/commit/${data.sha}` };
  }

  /** 앞으로만 감기(fast-forward). 그 사이 브랜치가 움직였으면 false */
  async updateBranch(branch, sha) {
    const res = await this.send('PATCH', this.repoPath(`/git/refs/heads/${encPath(branch)}`), { body: { sha, force: false } });
    if (res.ok) return true;
    if (res.status === 409) return false;
    if (res.status === 422) {
      let msg = '';
      try {
        msg = (await res.clone().json())?.message ?? '';
      } catch {
        /* 본문 없음 */
      }
      if (/fast[- ]?forward/i.test(msg)) return false;
    }
    throw await mapError(res);
  }
}
