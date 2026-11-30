/** MDX 본문 길이로 대략적인 읽는 시간(분)을 계산 — 한글 기준 분당 약 500자 */
export function readingMinutes(body: string | undefined) {
  if (!body) return 1;
  const text = body
    .replace(/^import .*$/gm, '')
    .replace(/<[^>]+>/g, '')
    .replace(/[#>*`$|\-_[\]()]/g, '')
    .replace(/\s+/g, '');
  return Math.max(1, Math.round(text.length / 500));
}
