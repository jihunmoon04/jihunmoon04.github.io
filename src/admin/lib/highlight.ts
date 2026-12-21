/**
 * 미리보기 코드 구문 강조 — 사이트와 같은 테마(min-light/min-dark + 명도 보정).
 * 정규식 엔진은 WebAssembly가 필요 없는 JavaScript 엔진을 쓰고, 언어 문법은 처음 쓰일 때만 불러온다.
 */
import type { Element, ElementContent, Root } from 'hast';
import type { HighlighterCore, LanguageRegistration } from '@shikijs/core';
import { DARK_FIXES, LIGHT_FIXES, patchThemeColors } from '../../lib/shiki-theme-fixes.mjs';

type LangLoader = () => Promise<{ default: LanguageRegistration[] }>;

const LANGS: Record<string, LangLoader> = {
  java: () => import('@shikijs/langs/java'),
  verilog: () => import('@shikijs/langs/verilog'),
  'system-verilog': () => import('@shikijs/langs/system-verilog'),
  vhdl: () => import('@shikijs/langs/vhdl'),
  c: () => import('@shikijs/langs/c'),
  cpp: () => import('@shikijs/langs/cpp'),
  python: () => import('@shikijs/langs/python'),
  javascript: () => import('@shikijs/langs/javascript'),
  typescript: () => import('@shikijs/langs/typescript'),
  jsx: () => import('@shikijs/langs/jsx'),
  tsx: () => import('@shikijs/langs/tsx'),
  json: () => import('@shikijs/langs/json'),
  shellscript: () => import('@shikijs/langs/shellscript'),
  powershell: () => import('@shikijs/langs/powershell'),
  tcl: () => import('@shikijs/langs/tcl'),
  html: () => import('@shikijs/langs/html'),
  css: () => import('@shikijs/langs/css'),
  yaml: () => import('@shikijs/langs/yaml'),
  sql: () => import('@shikijs/langs/sql'),
  diff: () => import('@shikijs/langs/diff'),
  go: () => import('@shikijs/langs/go'),
  rust: () => import('@shikijs/langs/rust'),
  kotlin: () => import('@shikijs/langs/kotlin'),
  xml: () => import('@shikijs/langs/xml'),
};

const ALIASES: Record<string, string> = {
  js: 'javascript', mjs: 'javascript', cjs: 'javascript', ts: 'typescript', mts: 'typescript',
  sh: 'shellscript', bash: 'shellscript', shell: 'shellscript', zsh: 'shellscript', console: 'shellscript',
  py: 'python', 'c++': 'cpp', h: 'c', hpp: 'cpp', yml: 'yaml', sv: 'system-verilog', systemverilog: 'system-verilog',
  v: 'verilog', ps1: 'powershell', ps: 'powershell', pwsh: 'powershell', xdc: 'tcl', golang: 'go', rs: 'rust',
  kt: 'kotlin', htm: 'html', svg: 'xml',
};

/** 사이트 코드 막대의 언어 이름 (src/lib/content-assets.mjs의 LANG_LABELS와 같게) */
const LABELS: Record<string, string> = {
  c: 'C', cpp: 'C++', java: 'Java', verilog: 'Verilog', 'system-verilog': 'SystemVerilog', tcl: 'Tcl / XDC',
  powershell: 'PowerShell', shellscript: 'Bash', typescript: 'TypeScript', tsx: 'TSX', javascript: 'JavaScript',
  jsx: 'JSX', json: 'JSON', css: 'CSS', html: 'HTML', python: 'Python', text: 'Text', plaintext: 'Text',
};

let highlighter: Promise<HighlighterCore> | null = null;
const loaded = new Set<string>();

async function getHighlighter() {
  highlighter ??= (async () => {
    const [{ createHighlighterCore }, { createJavaScriptRegexEngine }, light, dark] = await Promise.all([
      import('@shikijs/core'),
      import('@shikijs/engine-javascript'),
      import('@shikijs/themes/min-light'),
      import('@shikijs/themes/min-dark'),
    ]);
    return createHighlighterCore({
      themes: [patchThemeColors(light.default, LIGHT_FIXES), patchThemeColors(dark.default, DARK_FIXES)],
      langs: [],
      engine: createJavaScriptRegexEngine({ forgiving: true }),
    });
  })();
  return highlighter;
}

export function canonicalLang(raw: string): string | null {
  const l = raw.toLowerCase();
  const name = ALIASES[l] ?? l;
  return LANGS[name] ? name : null;
}

const textOf = (node: ElementContent): string =>
  node.type === 'text' ? node.value : 'children' in node ? (node.children as ElementContent[]).map(textOf).join('') : '';

const h = (tagName: string, properties: Record<string, unknown>, children: ElementContent[] = []): Element => ({
  type: 'element',
  tagName,
  properties: properties as Element['properties'],
  children,
});

/** rehype 플러그인: <pre><code class="language-x"> → 사이트와 같은 .code-block 묶음 */
export function rehypeHighlightPreview() {
  return async (tree: Root) => {
    const jobs: { parent: Root | Element; index: number; pre: Element }[] = [];
    const walk = (node: Root | Element) => {
      node.children.forEach((child, index) => {
        if (child.type !== 'element') return;
        if (child.tagName === 'pre' && child.children[0]?.type === 'element' && (child.children[0] as Element).tagName === 'code') {
          jobs.push({ parent: node, index, pre: child });
        } else walk(child);
      });
    };
    walk(tree);
    if (!jobs.length) return;

    let hl: HighlighterCore | null = null;
    for (const job of jobs) {
      const code = job.pre.children[0] as Element;
      const cls = ([] as unknown[]).concat(code.properties?.className ?? []).map(String);
      const rawLang = (cls.find((c) => c.startsWith('language-')) ?? 'language-text').slice('language-'.length);
      const source = textOf(code).replace(/\n$/, '');
      const lang = canonicalLang(rawLang);
      let pre: Element;
      if (lang) {
        try {
          hl ??= await getHighlighter();
          if (!loaded.has(lang)) {
            await hl.loadLanguage(...(await LANGS[lang]()).default);
            loaded.add(lang);
          }
          const out = hl.codeToHast(source, { lang, themes: { light: 'min-light', dark: 'min-dark' }, defaultColor: 'light' });
          pre = out.children[0] as Element;
        } catch {
          pre = h('pre', {}, [h('code', {}, [{ type: 'text', value: source }])]);
        }
      } else {
        pre = h('pre', {}, [h('code', {}, [{ type: 'text', value: source }])]);
      }
      const dataLanguage = lang ?? (rawLang.toLowerCase() || 'text');
      pre.properties = { ...pre.properties, className: ['astro-code', ...([] as unknown[]).concat(pre.properties?.className ?? []).map(String)], dataLanguage };
      const label = LABELS[dataLanguage] ?? (rawLang ? rawLang.toUpperCase() : 'TEXT');
      job.parent.children[job.index] = h('div', { className: ['code-block'] }, [
        h('div', { className: ['code-bar'] }, [h('span', { className: ['code-lang'] }, [{ type: 'text', value: label }])]),
        pre,
      ]);
    }
  };
}
