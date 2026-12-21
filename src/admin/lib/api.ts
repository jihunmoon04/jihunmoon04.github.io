/**
 * Worker API 클라이언트.
 * 세션 토큰은 이 탭의 sessionStorage에만 둔다 (탭을 닫으면 사라짐). 토큰은 Worker만 풀 수 있게 암호화돼 있고
 * GitHub 토큰 원문은 브라우저에 오지 않는다. 쿠키를 쓰지 않으므로 github.io ↔ workers.dev 타사 쿠키 차단과 무관하다.
 */
import type { Section } from './paths.ts';

const TOKEN_KEY = 'jihun-admin.session';
const VERIFIER_KEY = 'jihun-admin.verifier';

export class ApiError extends Error {
  status: number;
  code: string;
  details: Record<string, unknown>;
  constructor(status: number, code: string, message: string, details: Record<string, unknown> = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface BranchInfo {
  name: string;
  production: boolean;
  default: boolean;
}

export interface SessionInfo {
  user: { id: string; login: string; avatar: string };
  expiresAt: string;
  repo: string;
  branches: BranchInfo[];
  productionBranch: string;
  defaultBranch: string;
  limits: { metaBatch: number; maxChanges: number; maxTextBytes: number; maxImageBytes: number };
  mock: boolean;
}

export interface TreeFile {
  path: string;
  sha: string;
  size: number;
}

export interface TreeData {
  branch: string;
  head: string;
  production: boolean;
  roots: Record<Section, boolean>;
  series: { path: string; sha: string } | null;
  files: TreeFile[];
}

export interface FileData {
  path: string;
  sha: string;
  size: number;
  text: string;
}

export interface UploadResult {
  sha: string;
  mime: string;
  size: number;
  receipt: string;
}

export type Change =
  | { path: string; op: 'put'; content: string; expectedSha: string | null }
  | { path: string; op: 'put'; receipt: string; expectedSha: string | null }
  | { path: string; op: 'delete'; expectedSha: string };

export interface CommitResult {
  noop?: boolean;
  branch: string;
  head: string;
  production?: boolean;
  commit?: { sha: string; url: string };
  files: Record<string, string | null>;
}

export interface Conflict {
  path: string;
  reason: 'exists' | 'modified' | 'deleted' | 'parent_is_file' | 'is_folder';
  currentSha?: string;
}

function storage(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export function decodeBase64Utf8(b64: string): string {
  const bin = atob(b64.replace(/\s+/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder('utf-8').decode(bytes);
}

export function fileToBase64(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).replace(/^data:[^,]*,/, ''));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

export class AdminApi {
  base: string;
  token: string | null;
  onUnauthorized: (() => void) | null = null;

  constructor(base: string) {
    this.base = base.replace(/\/+$/, '');
    this.token = storage()?.getItem(TOKEN_KEY) ?? null;
  }

  setToken(token: string | null) {
    this.token = token;
    const s = storage();
    if (!s) return;
    if (token) s.setItem(TOKEN_KEY, token);
    else s.removeItem(TOKEN_KEY);
  }

  /** GitHub 로그인 시작 — 이 탭에만 남는 확인값(verifier)을 만들고 Worker로 이동 */
  async startLogin() {
    const verifier = b64url(crypto.getRandomValues(new Uint8Array(32)));
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
    storage()?.setItem(VERIFIER_KEY, verifier);
    const url = new URL(`${this.base}/auth/login`);
    url.searchParams.set('origin', window.location.origin);
    url.searchParams.set('challenge', b64url(digest));
    window.location.assign(url.toString());
  }

  /** 로그인에서 돌아온 #handoff 값을 세션 토큰으로 바꾼다 */
  async completeLogin(handoff: string) {
    const verifier = storage()?.getItem(VERIFIER_KEY);
    storage()?.removeItem(VERIFIER_KEY);
    if (!verifier) throw new ApiError(400, 'no_verifier', '이 탭에서 시작한 로그인이 아닙니다. 로그인 버튼을 다시 눌러 주세요.');
    const data = await this.request<{ token: string; expiresAt: string }>('POST', '/auth/exchange', { json: { handoff, verifier }, auth: false });
    this.setToken(data.token);
    return data;
  }

  async logout() {
    try {
      if (this.token) await this.request('POST', '/auth/logout', { json: {} });
    } finally {
      this.setToken(null);
    }
  }

  async request<T>(
    method: 'GET' | 'POST',
    path: string,
    opts: { json?: unknown; text?: string; auth?: boolean; raw?: boolean; signal?: AbortSignal } = {}
  ): Promise<T> {
    const headers: Record<string, string> = {};
    if (opts.auth !== false) {
      if (!this.token) throw new ApiError(401, 'no_session', '로그인이 필요합니다.');
      headers.Authorization = `Bearer ${this.token}`;
    }
    let body: string | undefined;
    if (opts.json !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(opts.json);
    } else if (opts.text !== undefined) {
      headers['Content-Type'] = 'text/plain; charset=utf-8';
      body = opts.text;
    }
    let res: Response;
    try {
      res = await fetch(`${this.base}${path}`, { method, headers, body, signal: opts.signal, credentials: 'omit', cache: 'no-store' });
    } catch (e) {
      if ((e as Error).name === 'AbortError') throw e;
      throw new ApiError(0, 'network', `관리 서버(Worker)에 연결하지 못했습니다. 인터넷 연결과 Worker 주소(${this.base})를 확인하세요.`);
    }
    if (!res.ok) {
      let err: { code?: string; message?: string } & Record<string, unknown> = {};
      try {
        err = (await res.json()).error ?? {};
      } catch {
        /* 본문 없음 */
      }
      const { code = 'http_error', message = `요청이 실패했습니다 (${res.status}).`, ...details } = err;
      const e = new ApiError(res.status, code, message, details);
      if (res.status === 401 && opts.auth !== false) {
        this.setToken(null);
        this.onUnauthorized?.();
      }
      throw e;
    }
    if (opts.raw) return (await res.blob()) as T;
    return (await res.json()) as T;
  }

  health() {
    return this.request<{ ok: boolean; configured: boolean; problems: string[]; mock: boolean; version: string }>('GET', '/health', { auth: false });
  }
  session() {
    return this.request<SessionInfo>('GET', '/api/session');
  }
  tree(branch: string) {
    return this.request<TreeData>('GET', `/api/tree?branch=${encodeURIComponent(branch)}`);
  }
  meta(branch: string, ref: string, paths: string[]) {
    return this.request<{ items: { path: string; head?: string; complete?: boolean; error?: string }[] }>('POST', '/api/meta', {
      json: { branch, ref, paths },
    });
  }
  async file(branch: string, path: string): Promise<FileData> {
    const d = await this.request<{ path: string; sha: string; size: number; content: string }>(
      'GET',
      `/api/file?branch=${encodeURIComponent(branch)}&path=${encodeURIComponent(path)}`
    );
    return { path: d.path, sha: d.sha, size: d.size, text: decodeBase64Utf8(d.content) };
  }
  raw(branch: string, path: string) {
    return this.request<Blob>('GET', `/api/raw?branch=${encodeURIComponent(branch)}&path=${encodeURIComponent(path)}`, { raw: true });
  }
  async upload(file: Blob): Promise<UploadResult> {
    return this.request<UploadResult>('POST', '/api/blob', { text: await fileToBase64(file) });
  }
  commit(body: { branch: string; message: string; confirmProduction: boolean; changes: Change[] }) {
    return this.request<CommitResult>('POST', '/api/commit', { json: body });
  }
}

/** 로그인 화면으로 돌아온 #error= 값 → 안내 문구 */
export function loginErrorText(code: string): string {
  const map: Record<string, string> = {
    state_expired: '로그인 시간(10분)이 지났거나 다른 탭에서 로그인을 새로 시작했습니다. 다시 로그인하세요.',
    state_mismatch: '로그인 확인값이 맞지 않습니다. 다시 로그인하세요.',
    access_denied: 'GitHub에서 승인을 취소했습니다.',
    not_owner: '사이트 소유자 계정만 쓸 수 있습니다. GitHub에 다른 계정으로 로그인되어 있다면 로그아웃한 뒤 다시 시도하세요. (받은 권한은 즉시 폐기했습니다)',
    scope_missing: '저장소 쓰기 권한을 승인해야 관리자 화면을 쓸 수 있습니다.',
    token_exchange_failed: 'GitHub 로그인 처리 중 오류가 났습니다. Worker의 Client ID·Secret과 콜백 주소 설정을 확인하세요.',
    user_lookup_failed: 'GitHub 사용자 정보를 가져오지 못했습니다. 잠시 뒤 다시 시도하세요.',
    no_code: 'GitHub에서 로그인 코드를 받지 못했습니다. 다시 시도하세요.',
  };
  return map[code] ?? `로그인하지 못했습니다 (${code}).`;
}
