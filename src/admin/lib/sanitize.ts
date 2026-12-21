/**
 * 미리보기용 HTML 정화 (hast 트리). 글 안의 원시 HTML 중 안전한 태그·속성만 남긴다.
 * 미리보기 iframe도 스크립트가 꺼진 sandbox라서 이중으로 막는다.
 * 이 정화는 사이트 빌드에는 쓰이지 않는다 — 실제 사이트는 지금처럼 Astro가 렌더링한다.
 */
import type { Element, ElementContent, Nodes, Root } from 'hast';

/** 내용째 버리는 태그 */
const DROP = new Set([
  'script', 'style', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'link', 'meta', 'base',
  'template', 'noscript', 'svg', 'math', 'textarea', 'select', 'option', 'button', 'dialog', 'portal',
  'title', 'head', 'canvas', 'param', 'video', 'audio', 'source', 'track', 'marquee', 'xmp', 'plaintext',
]);

/** 그대로 두는 태그 (나머지는 껍데기만 벗기고 내용은 남김) */
const KEEP = new Set([
  'a', 'abbr', 'article', 'aside', 'b', 'bdi', 'bdo', 'blockquote', 'br', 'caption', 'center', 'cite', 'code',
  'col', 'colgroup', 'dd', 'del', 'details', 'dfn', 'div', 'dl', 'dt', 'em', 'figcaption', 'figure', 'footer',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'i', 'img', 'input', 'ins', 'kbd', 'li', 'mark', 'ol',
  'p', 'pre', 'q', 'rp', 'rt', 'ruby', 's', 'samp', 'section', 'small', 'span', 'strong', 'sub', 'summary', 'sup',
  'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'time', 'tr', 'u', 'ul', 'var', 'wbr', 'picture',
]);

const ATTRS = new Set([
  'id', 'className', 'title', 'alt', 'src', 'href', 'width', 'height', 'align', 'colSpan', 'rowSpan', 'open',
  'lang', 'dir', 'start', 'reversed', 'type', 'checked', 'disabled', 'cite', 'dateTime', 'style', 'role',
  'loading', 'decoding', 'rel', 'value', 'span', 'abbr', 'scope', 'headers',
]);

const SAFE_URL = /^(?:https?:|mailto:|tel:|#|\/|\.{0,2}\/|[^:/?#]+(?:[/?#]|$))/i;
const SAFE_IMG_DATA = /^data:image\/(?:png|gif|jpeg|webp|avif);base64,[a-z0-9+/=\s]+$/i;
const BAD_STYLE = /url\s*\(|expression\s*\(|@import|javascript:|behavior\s*:|-moz-binding/i;

function cleanUrl(value: unknown, image: boolean): string | null {
  if (typeof value !== 'string') return null;
  const v = value.trim();
  // 제어 문자를 끼워 넣어 javascript:를 숨기는 경우까지 막는다
  const squashed = v.replace(/[\u0000- ]+/g, '').toLowerCase();
  if (/^(?:javascript|vbscript|data|blob|file):/.test(squashed)) {
    return image && SAFE_IMG_DATA.test(v) ? v : null;
  }
  return SAFE_URL.test(v) ? v : null;
}

function cleanProps(el: Element) {
  const props = el.properties ?? {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(props)) {
    const lower = k.toLowerCase();
    if (lower.startsWith('on') || lower === 'srcdoc' || lower === 'formaction' || lower === 'srcset') continue;
    const isData = /^data[A-Z]/.test(k) || /^aria[A-Z]/.test(k);
    if (!ATTRS.has(k) && !isData) continue;
    if (k === 'href' || k === 'cite') {
      const u = cleanUrl(v, false);
      if (u === null) continue;
      out[k] = u;
      continue;
    }
    if (k === 'src') {
      const u = cleanUrl(v, true);
      if (u === null) continue;
      out[k] = u;
      continue;
    }
    if (k === 'style') {
      if (typeof v !== 'string' || BAD_STYLE.test(v)) continue;
      out[k] = v;
      continue;
    }
    if (k === 'type' && el.tagName === 'input' && v !== 'checkbox') continue;
    out[k] = v;
  }
  el.properties = out as Element['properties'];
}

function cleanChildren(children: ElementContent[]): ElementContent[] {
  const out: ElementContent[] = [];
  for (const child of children) {
    if (child.type === 'comment') continue;
    if (child.type !== 'element') {
      out.push(child);
      continue;
    }
    const tag = child.tagName.toLowerCase();
    if (DROP.has(tag)) continue;
    if (tag === 'input' && (child.properties?.type !== 'checkbox')) continue;
    child.children = cleanChildren(child.children as ElementContent[]);
    if (!KEEP.has(tag)) {
      out.push(...(child.children as ElementContent[]));
      continue;
    }
    cleanProps(child);
    if (tag === 'input') child.properties = { ...child.properties, disabled: true };
    if (tag === 'a') child.properties = { ...child.properties, rel: ['noopener', 'noreferrer'] };
    out.push(child);
  }
  return out;
}

export function sanitizeTree(tree: Nodes): void {
  if ('children' in tree) (tree as Root).children = cleanChildren((tree as Root).children as ElementContent[]) as Root['children'];
}

/** unified 플러그인 */
export function rehypeSanitizePreview() {
  return (tree: Root) => sanitizeTree(tree);
}
