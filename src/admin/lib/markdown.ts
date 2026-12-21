/**
 * 실시간 미리보기 렌더링 — 사이트와 같은 remark 플러그인(GFM 한 물결 끄기, 한글 강조, 수식)과
 * KaTeX·구문 강조를 쓰되, 실행되는 것은 아무것도 없다.
 *
 * 미리보기 한계 (화면에도 안내):
 * - MDX의 import/export와 컴포넌트(<WebSlideDeck … /> 등)는 실행하지 않고 자리 표시로 바꾼다.
 * - 본문 HTML 그림(./figures/x.html)은 실행하지 않고 자리 표시로 보인다.
 * - 원시 HTML은 안전한 태그·속성만 남긴다. 실제 사이트에서는 원래대로 보인다.
 */
import { unified, type Processor } from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import remarkCjkFriendly from 'remark-cjk-friendly';
import remarkMath from 'remark-math';
import remarkRehype from 'remark-rehype';
import rehypeRaw from 'rehype-raw';
import rehypeKatex from 'rehype-katex';
import rehypeStringify from 'rehype-stringify';
import type { Root as MdRoot, RootContent, Paragraph, Image, Parent } from 'mdast';
import { rehypeSanitizePreview } from './sanitize.ts';
import { rehypeHighlightPreview } from './highlight.ts';
import { IMAGE_RE, resolveFromDoc } from './paths.ts';

export const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const HTML_RE = /\.html?(?:[?#].*)?$/i;

/** 지금 렌더링 중인 글의 경로 (상대 경로 그림 해석용) */
let currentDoc = '';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export interface MdxNotes {
  esm: number;
  components: string[];
}

/** JSX 요소 하나의 끝 위치 (text[start] === '<') */
function scanJsx(text: string, start: number, name: string): number {
  let i = start + 1 + name.length;
  let depth = 0;
  let quote: string | null = null;
  for (; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{') depth++;
    else if (c === '}') depth = Math.max(0, depth - 1);
    else if (depth === 0 && c === '/' && text[i + 1] === '>') return i + 2;
    else if (depth === 0 && c === '>') {
      const close = text.indexOf(`</${name}>`, i);
      return close === -1 ? text.length : close + name.length + 3;
    }
  }
  return text.length;
}

/** import/export 한 문장의 끝 (괄호가 닫히고 줄이 끝날 때) */
function scanEsm(text: string, start: number): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{' || c === '(' || c === '[') depth++;
    else if (c === '}' || c === ')' || c === ']') depth = Math.max(0, depth - 1);
    else if (c === '\n' && depth === 0) {
      // 다음 줄이 이어지는 연산자로 시작하지 않으면 끝
      if (!/^\s*[.,=+?:|&]/.test(text.slice(i + 1, i + 40))) return i + 1;
    }
  }
  return text.length;
}

/**
 * MDX → 미리보기용 마크다운. 코드 블록 안은 건드리지 않는다.
 */
export function preprocessMdx(src: string): { text: string; notes: MdxNotes } {
  const notes: MdxNotes = { esm: 0, components: [] };
  let out = '';
  let i = 0;
  let fence: string | null = null;
  while (i < src.length) {
    const lineEnd = src.indexOf('\n', i);
    const end = lineEnd === -1 ? src.length : lineEnd + 1;
    const line = src.slice(i, end);
    const f = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (fence) {
      out += line;
      if (f && f[1][0] === fence[0] && f[1].length >= fence.length && !line.slice(f[0].length).trim()) fence = null;
      i = end;
      continue;
    }
    if (f) {
      fence = f[1];
      out += line;
      i = end;
      continue;
    }
    if (/^(import|export)\s/.test(line)) {
      const stop = scanEsm(src, i);
      notes.esm++;
      out += '\n'.repeat((src.slice(i, stop).match(/\n/g) ?? []).length);
      i = stop;
      continue;
    }
    const comp = /^(\s*)<([A-Z][\w.]*)/.exec(line);
    if (comp) {
      const start = i + comp[1].length;
      const stop = scanJsx(src, start, comp[2]);
      notes.components.push(comp[2]);
      const lines = (src.slice(i, stop).match(/\n/g) ?? []).length;
      // 줄 수를 그대로 두어 편집기와 미리보기의 위치가 어긋나지 않게 한다
      out += `<div class="adm-ph adm-ph-mdx">MDX 컴포넌트 <code>&lt;${esc(comp[2])}&gt;</code> — 미리보기에서는 실행하지 않습니다</div>${'\n'.repeat(lines)}`;
      i = stop;
      // 같은 줄에 남은 글자는 버리지 않는다
      continue;
    }
    if (/^\s*\{\/\*[\s\S]*?\*\/\}\s*$/.test(line)) {
      out += '\n';
      i = end;
      continue;
    }
    out += line;
    i = end;
  }
  return { text: out, notes };
}

const isOnlyImage = (p: Paragraph) => {
  const kids = p.children.filter((k) => !(k.type === 'text' && !k.value.trim()));
  return kids.length === 1 && kids[0].type === 'image' ? (kids[0] as Image) : null;
};

/** 상대 경로 그림은 나중에 화면이 API로 불러 채우도록 표시만 해 둔다 */
function remarkPreviewAssets() {
  return (tree: MdRoot) => {
    const opts = { docPath: currentDoc };
    const visit = (node: Parent) => {
      node.children = node.children.map((child) => {
        if (child.type === 'paragraph') {
          const img = isOnlyImage(child as Paragraph);
          if (img && HTML_RE.test(img.url)) {
            const file = decodeURIComponent(img.url.split(/[?#]/)[0].split('/').pop() || '');
            return {
              type: 'html',
              value: `<figure class="viz-plate adm-ph-figure"><div class="adm-ph">HTML 그림 <code>${esc(file)}</code><br>스크립트가 있는 그림이라 미리보기에서는 실행하지 않습니다. 저장 후 사이트에서 확인하세요.</div><figcaption class="viz-cap"><span class="viz-t">${esc(img.alt || '')}</span></figcaption></figure>`,
            } as RootContent;
          }
        }
        if (child.type === 'image') {
          const img = child as Image;
          const repo = resolveFromDoc(opts.docPath, img.url);
          if (repo && IMAGE_RE.test(repo)) {
            img.data = { ...img.data, hProperties: { ...(img.data?.hProperties ?? {}), dataAdmSrc: repo, className: ['adm-img'] } };
            img.url = PIXEL;
          }
        }
        if ('children' in child) visit(child as Parent);
        return child;
      });
    };
    visit(tree as unknown as Parent);
  };
}

let processor: Processor<any, any, any, any, string> | null = null;

function getProcessor() {
  processor ??= unified()
    .use(remarkParse)
    .use(remarkGfm, { singleTilde: false })
    .use(remarkCjkFriendly)
    .use(remarkMath)
    .use(remarkPreviewAssets)
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeSanitizePreview)
    .use(rehypeKatex, { strict: 'ignore' })
    .use(rehypeHighlightPreview)
    .use(rehypeStringify) as unknown as Processor<any, any, any, any, string>;
  return processor;
}

export interface RenderResult {
  html: string;
  mdx: MdxNotes | null;
  ms: number;
}

export async function renderMarkdown(body: string, docPath: string, isMdx: boolean): Promise<RenderResult> {
  const t0 = performance.now();
  let text = body;
  let mdx: MdxNotes | null = null;
  if (isMdx) {
    const pre = preprocessMdx(body);
    text = pre.text;
    mdx = pre.notes;
  }
  currentDoc = docPath;
  const file = await getProcessor().process(text);
  return { html: String(file), mdx, ms: Math.round(performance.now() - t0) };
}
