/**
 * 응답·오류 형식. 모든 API 오류는 { error: { code, message, ...details } } 이고 message는 한국어.
 */
export class ApiError extends Error {
  /**
   * @param {number} status HTTP 상태
   * @param {string} code 기계가 읽는 오류 이름
   * @param {string} message 사람에게 보여줄 한국어 설명
   * @param {Record<string, unknown>} [details]
   */
  constructor(status, code, message, details = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const BASE_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
};

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...BASE_HEADERS, ...headers },
  });
}

export function errorResponse(err) {
  if (err instanceof ApiError) {
    return json({ error: { code: err.code, message: err.message, ...err.details } }, err.status);
  }
  // 예상하지 못한 오류: 내부 내용(토큰·스택)을 밖으로 내보내지 않는다
  console.error('unexpected error', err && err.stack ? err.stack : err);
  return json({ error: { code: 'internal', message: 'Worker 내부 오류가 났습니다. 잠시 뒤 다시 시도하세요.' } }, 500);
}

export function redirect(location, headers = {}) {
  return new Response(null, { status: 302, headers: { Location: location, ...BASE_HEADERS, ...headers } });
}

/** 관리자 화면 주소에서 온 요청에만 CORS 허용 헤더를 붙인다 (와일드카드 없음) */
export function withCors(response, origin) {
  const res = new Response(response.body, response);
  res.headers.set('Access-Control-Allow-Origin', origin);
  res.headers.append('Vary', 'Origin');
  return res;
}

export function preflight(origin) {
  return new Response(null, {
    status: 204,
    headers: {
      ...BASE_HEADERS,
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Max-Age': '600',
      Vary: 'Origin',
    },
  });
}

/** 본문 크기를 먼저 확인하고 읽는다 */
export async function readText(request, maxBytes) {
  const len = Number(request.headers.get('Content-Length') || 'NaN');
  if (Number.isFinite(len) && len > maxBytes) {
    throw new ApiError(413, 'too_large', `요청이 너무 큽니다 (최대 ${formatBytes(maxBytes)}).`);
  }
  const text = await request.text();
  // Content-Length가 없던 경우 대비 (UTF-16 길이 ≤ 바이트 길이이므로 근사로 충분)
  if (text.length > maxBytes) throw new ApiError(413, 'too_large', `요청이 너무 큽니다 (최대 ${formatBytes(maxBytes)}).`);
  return text;
}

export async function readJson(request, maxBytes) {
  const type = (request.headers.get('Content-Type') || '').toLowerCase();
  if (!type.startsWith('application/json')) {
    throw new ApiError(415, 'unsupported_media_type', 'JSON 요청(Content-Type: application/json)만 받습니다.');
  }
  const text = await readText(request, maxBytes);
  try {
    const data = JSON.parse(text);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('not object');
    return data;
  } catch {
    throw new ApiError(400, 'bad_json', '요청 본문이 올바른 JSON 객체가 아닙니다.');
  }
}

export function formatBytes(n) {
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(n % (1024 * 1024) ? 1 : 0)}MB`;
  if (n >= 1024) return `${Math.round(n / 1024)}KB`;
  return `${n}B`;
}

/** 오류 페이지 대신 쓰는 아주 작은 HTML (스크립트 없음) */
export function htmlPage(title, body, status = 200) {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  return new Response(
    `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title><body style="font:16px/1.6 system-ui,sans-serif;max-width:560px;margin:12vh auto;padding:0 20px"><h1 style="font-size:20px">${esc(title)}</h1><p>${esc(body)}</p></body></html>`,
    {
      status,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
        ...BASE_HEADERS,
      },
    }
  );
}
