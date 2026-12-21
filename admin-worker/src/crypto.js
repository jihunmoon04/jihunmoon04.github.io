/**
 * 암호 도구 — Workers와 Node 18+ 모두에 있는 Web Crypto만 사용한다.
 *
 * - seal/unseal: AES-256-GCM으로 JSON을 암호화·서명한 토큰 (세션, OAuth state 쿠키, 로그인 인계, 업로드 영수증)
 *   용도(purpose)마다 HKDF로 다른 키를 만들어, 한 용도의 토큰을 다른 용도로 재사용할 수 없게 한다.
 * - gitBlobSha: Git이 파일 내용에 매기는 SHA-1 (커밋 후 새 sha를 추가 요청 없이 계산)
 */
const enc = new TextEncoder();
const dec = new TextDecoder();

export const utf8 = (s) => enc.encode(s);

/** Uint8Array → base64url (패딩 없음) */
export function b64urlEncode(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** base64url → Uint8Array. 형식이 틀리면 예외 */
export function b64urlDecode(str) {
  if (typeof str !== 'string' || !/^[A-Za-z0-9_-]*$/.test(str)) throw new Error('bad base64url');
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** 표준 base64의 앞부분만 바이트로 (업로드 파일의 형식 확인용) */
export function b64Prefix(b64, bytes = 32) {
  const chars = Math.ceil(bytes / 3) * 4;
  const head = b64.slice(0, chars).replace(/=+$/, '');
  const bin = atob(head + '==='.slice((head.length + 3) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export const randomToken = (n = 32) => b64urlEncode(crypto.getRandomValues(new Uint8Array(n)));

export async function sha256b64url(text) {
  return b64urlEncode(new Uint8Array(await crypto.subtle.digest('SHA-256', utf8(text))));
}

/** 길이가 다르면 false. 같은 길이면 끝까지 비교 (시간으로 내용 추측 방지) */
export function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** git hash-object와 같은 값: sha1("blob <길이>\0" + 내용) */
export async function gitBlobSha(bytes) {
  const header = utf8(`blob ${bytes.length}\0`);
  const all = new Uint8Array(header.length + bytes.length);
  all.set(header);
  all.set(bytes, header.length);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-1', all));
  return [...digest].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const keyCache = new Map();

async function keyFor(secret, purpose) {
  const id = `${purpose}\u0000${secret}`;
  let key = keyCache.get(id);
  if (!key) {
    const base = await crypto.subtle.importKey('raw', utf8(secret), 'HKDF', false, ['deriveKey']);
    key = await crypto.subtle.deriveKey(
      { name: 'HKDF', hash: 'SHA-256', salt: utf8('jihun-admin'), info: utf8(`v1/${purpose}`) },
      base,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
    if (keyCache.size > 32) keyCache.clear();
    keyCache.set(id, key);
  }
  return key;
}

const PREFIX = 'v1.';
export const MAX_SEALED_LENGTH = 8192;

/** payload(JSON) → 'v1.<iv+암호문>' */
export async function seal(secret, purpose, payload) {
  const key = await keyFor(secret, purpose);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: utf8(purpose) }, key, utf8(JSON.stringify(payload)))
  );
  const out = new Uint8Array(iv.length + ct.length);
  out.set(iv);
  out.set(ct, iv.length);
  return PREFIX + b64urlEncode(out);
}

/**
 * 토큰 → payload. 위조·다른 용도·만료(exp, ms)면 null. 예외를 던지지 않는다.
 */
export async function unseal(secret, purpose, token, now = Date.now()) {
  try {
    if (typeof token !== 'string' || !token.startsWith(PREFIX) || token.length > MAX_SEALED_LENGTH) return null;
    const raw = b64urlDecode(token.slice(PREFIX.length));
    if (raw.length < 12 + 16) return null;
    const key = await keyFor(secret, purpose);
    const pt = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: raw.subarray(0, 12), additionalData: utf8(purpose) },
      key,
      raw.subarray(12)
    );
    const payload = JSON.parse(dec.decode(pt));
    if (!payload || typeof payload !== 'object') return null;
    if (typeof payload.exp !== 'number' || payload.exp <= now) return null;
    return payload;
  } catch {
    return null;
  }
}
