import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHighlighter } from 'shiki';
import { parse as parseYaml } from 'yaml';
import { getShikiThemes } from './shiki-themes.mjs';

const CONTENT_EXTS = new Set(['.md', '.mdx']);
const IGNORED_FILES = new Set(['series.json', '_course.json', '_project.json', '_unit.json', '_part.json', '.DS_Store', 'Thumbs.db']);

const MIME_TYPES = {
  '.pdf': 'application/pdf',
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.java': 'text/plain; charset=utf-8',
  '.c': 'text/plain; charset=utf-8',
  '.py': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.zip': 'application/zip',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

const LANG_LABELS = {
  c: 'C',
  cpp: 'C++',
  java: 'Java',
  verilog: 'Verilog',
  systemverilog: 'SystemVerilog',
  tcl: 'Tcl / XDC',
  powershell: 'PowerShell',
  bash: 'Bash',
  sh: 'Shell',
  ts: 'TypeScript',
  tsx: 'TSX',
  js: 'JavaScript',
  jsx: 'JSX',
  json: 'JSON',
  css: 'CSS',
  html: 'HTML',
  python: 'Python',
  text: 'Text',
  plaintext: 'Text',
};

let javaHighlighterPromise = null;

async function getJavaHighlighter() {
  if (!javaHighlighterPromise) {
    javaHighlighterPromise = (async () => {
      const themes = await getShikiThemes();
      const highlighter = await createHighlighter({
        themes: [themes.light, themes.dark],
        langs: ['java'],
      });
      return { highlighter, themes };
    })();
  }
  return javaHighlighterPromise;
}

async function disposeJavaHighlighter() {
  if (!javaHighlighterPromise) return;
  const { highlighter } = await javaHighlighterPromise;
  javaHighlighterPromise = null;
  highlighter.dispose();
}

function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function resolveBackHref(contentRoot, javaFullPath) {
  let dir = path.dirname(javaFullPath);
  while (dir.startsWith(contentRoot)) {
    const mdFiles = fs
      .readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isFile() && CONTENT_EXTS.has(path.extname(e.name).toLowerCase()))
      .map((e) => e.name)
      .sort();
    if (mdFiles.length > 0) {
      const rel = path.relative(contentRoot, path.join(dir, mdFiles[0])).split(path.sep).join('/');
      const slug = rel.replace(/\.mdx?$/i, '').replace(/\/index$/i, '');
      return `/${slug}`;
    }
    if (dir === contentRoot) break;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return '/archive';
}

async function renderJavaViewerHtml(source, { fileName, relPath, rawHref, backHref }) {
  const { highlighter, themes } = await getJavaHighlighter();
  const highlighted = highlighter.codeToHtml(source, {
    lang: 'java',
    themes: { light: themes.light, dark: themes.dark },
  });
  const rawJson = JSON.stringify(source).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="ko" data-theme="paper">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light dark" />
<title>${escapeHtml(fileName)} — 문지훈</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&family=Noto+Sans+KR:wght@400;500;700&family=Noto+Serif+KR:wght@700;900&display=swap" />
<script>
(() => {
  let saved = null;
  try { saved = localStorage.getItem('site-theme'); } catch {}
  document.documentElement.dataset.theme = saved === 'night' || saved === 'cyberpunk' ? 'night' : 'paper';
})();
</script>
<style>
  :root,
  html[data-theme='paper'] {
    color-scheme: light;
    --paper: #ffffff;
    --paper-2: #f4f4f5;
    --ink: #18181b;
    --ink-2: #3f3f46;
    --muted: #71717a;
    --code-muted: #52525b;
    --rule: #d4d4d8;
    --rule-soft: #e4e4e7;
  }
  html[data-theme='night'] {
    color-scheme: dark;
    --paper: #111113;
    --paper-2: #1c1c1f;
    --ink: #e4e4e7;
    --ink-2: #d4d4d8;
    --muted: #a1a1aa;
    --code-muted: #a1a1aa;
    --rule: #3f3f46;
    --rule-soft: rgba(236, 233, 226, 0.2);
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--paper);
    color: var(--ink);
    font: 14px/1.6 'Noto Sans KR', system-ui, sans-serif;
  }
  main {
    max-width: 960px;
    margin: 0 auto;
    padding: 24px 18px 56px;
  }
  .topbar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 10px 16px;
    padding-bottom: 14px;
    border-bottom: 1.5px solid var(--rule);
  }
  .title-wrap { min-width: 0; }
  h1 {
    margin: 0;
    font: 900 20px/1.25 'JetBrains Mono', ui-monospace, monospace;
    overflow-wrap: anywhere;
  }
  .path {
    display: block;
    margin-top: 2px;
    font: 12px/1.4 'JetBrains Mono', ui-monospace, monospace;
    color: var(--muted);
    overflow-wrap: anywhere;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }
  .btn {
    appearance: none;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 5px 11px;
    border: 1px solid var(--rule-soft);
    background: transparent;
    color: var(--ink);
    text-decoration: none;
    font: 500 12.5px/1.3 'Noto Sans KR', system-ui, sans-serif;
    cursor: pointer;
    transition: background 0.14s, border-color 0.14s;
  }
  .btn:hover {
    border-color: var(--rule);
    background: var(--paper-2);
  }
  .status-msg {
    font-size: 12px;
    color: var(--muted);
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
  .code-frame {
    margin-top: 16px;
    border: 1px solid var(--rule-soft);
    background: var(--paper-2);
    overflow-x: auto;
  }
  .shiki {
    margin: 0;
    padding: 14px 16px;
    background-color: var(--paper-2) !important;
    font-family: 'JetBrains Mono', ui-monospace, 'SFMono-Regular', monospace;
    font-size: 13.5px;
    line-height: 1.65;
    tab-size: 4;
  }
  html[data-theme='night'] .shiki,
  html[data-theme='night'] .shiki span {
    color: var(--shiki-dark) !important;
  }
  .shiki code {
    display: block;
    counter-reset: line;
  }
  .shiki .line {
    display: inline-block;
    width: 100%;
  }
  .shiki .line::before {
    counter-increment: line;
    content: counter(line);
    display: inline-block;
    width: 2.6em;
    margin-right: 14px;
    text-align: right;
    color: var(--code-muted);
    user-select: none;
  }
</style>
</head>
<body>
<main>
  <header class="topbar">
    <div class="title-wrap">
      <h1>${escapeHtml(fileName)}</h1>
      <span class="path">${escapeHtml(relPath)}</span>
    </div>
    <div class="actions">
      <a class="btn" id="back-link" href="${escapeHtml(backHref)}">← 글로 돌아가기</a>
      <button type="button" class="btn" id="copy-btn">코드 복사</button>
      <a class="btn" href="${escapeHtml(rawHref)}" download="${escapeHtml(fileName)}">원본 .java 다운로드</a>
      <button type="button" class="btn" id="theme-btn">어둡게</button>
      <span class="status-msg sr-only" id="copy-status" role="status" aria-live="polite"></span>
    </div>
  </header>
  <div class="code-frame">${highlighted}</div>
</main>
<script type="application/json" id="raw-code">${rawJson}</script>
<script>
(() => {
  const raw = JSON.parse(document.getElementById('raw-code').textContent);
  const copyBtn = document.getElementById('copy-btn');
  const copyStatus = document.getElementById('copy-status');
  const themeBtn = document.getElementById('theme-btn');
  const backLink = document.getElementById('back-link');

  try {
    if (document.referrer) {
      const ref = new URL(document.referrer);
      if (
        ref.origin === location.origin &&
        ref.pathname.startsWith('/') &&
        !ref.pathname.startsWith('//') &&
        ref.pathname !== location.pathname
      ) {
        backLink.href = ref.pathname + ref.search + ref.hash;
      }
    }
  } catch {}

  let resetTimer = 0;
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(raw);
      copyBtn.textContent = '복사됨';
      copyStatus.textContent = '코드가 클립보드에 복사되었습니다.';
    } catch {
      let selected = false;
      try {
        const codeEl = document.querySelector('.shiki code');
        const sel = window.getSelection();
        if (codeEl && sel) {
          const range = document.createRange();
          range.selectNodeContents(codeEl);
          sel.removeAllRanges();
          sel.addRange(range);
          selected = sel.rangeCount > 0;
        }
      } catch {}
      if (selected) {
        copyBtn.textContent = '선택됨';
        copyStatus.textContent = '코드가 선택되었습니다. Ctrl+C(또는 Command+C)를 눌러 복사하세요.';
        copyStatus.classList.remove('sr-only');
      } else {
        copyBtn.textContent = '복사 실패';
        copyStatus.textContent = '자동 복사에 실패했습니다. 코드를 직접 선택해 복사하세요.';
        copyStatus.classList.remove('sr-only');
      }
    }
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => {
      copyBtn.textContent = '코드 복사';
    }, 1800);
  });

  const syncThemeLabel = () => {
    const night = document.documentElement.dataset.theme === 'night';
    themeBtn.textContent = night ? '밝게' : '어둡게';
  };
  syncThemeLabel();

  themeBtn.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'night' ? 'paper' : 'night';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('site-theme', next); } catch {}
    syncThemeLabel();
  });
})();
</script>
</body>
</html>`;
}

function isAssetFile(fileName) {
  const ext = path.extname(fileName).toLowerCase();
  return !CONTENT_EXTS.has(ext) && !IGNORED_FILES.has(fileName) && !fileName.startsWith('.');
}

function walkAssets(dir, baseDir, results = []) {
  if (!fs.existsSync(dir)) return results;
  // A folder-based draft owns its figures. Skip the entire subtree in production.
  const collection = path.relative(baseDir, dir).split(path.sep)[0];
  if (collection === 'posts' || collection === 'projects') {
    for (const name of ['index.md', 'index.mdx']) {
      const file = path.join(dir, name);
      if (!fs.existsSync(file)) continue;
      const fm = fs.readFileSync(file, 'utf8').match(/^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/);
      if (fm && parseYaml(fm[1])?.draft === true) return results;
    }
  }
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkAssets(full, baseDir, results);
    } else if (entry.isFile() && isAssetFile(entry.name)) {
      results.push({
        fullPath: full,
        relPath: path.relative(baseDir, full).split(path.sep).join('/'),
      });
    }
  }
  return results;
}

/**
 * Astro integration that serves colocated non-Markdown files (PDF, HTML slides, images, etc.)
 * inside `src/content/**` during dev and copies them into `dist/**` during build.
 * For `.java` files, also emits `<file>.java.html` UTF-8 syntax-highlighted viewer pages.
 */
export function contentAssetsIntegration() {
  let contentRoot = '';

  return {
    name: 'content-assets',
    hooks: {
      'astro:config:setup': ({ config, updateConfig }) => {
        contentRoot = path.join(fileURLToPath(config.root), 'src', 'content');

        updateConfig({
          vite: {
            plugins: [
              {
                name: 'serve-content-assets',
                configureServer(server) {
                  server.middlewares.use(async (req, res, next) => {
                    const rawUrl = req.url?.split('?')[0];
                    if (!rawUrl || rawUrl === '/') return next();

                    let decoded;
                    try {
                      decoded = decodeURIComponent(rawUrl).replace(/^\/+/, '');
                    } catch {
                      return next();
                    }

                    if (decoded.endsWith('.java.html')) {
                      const javaRel = decoded.slice(0, -5);
                      const javaCandidate = path.resolve(contentRoot, javaRel);
                      if (
                        javaCandidate.startsWith(contentRoot + path.sep) &&
                        fs.existsSync(javaCandidate) &&
                        fs.statSync(javaCandidate).isFile()
                      ) {
                        try {
                          const source = fs.readFileSync(javaCandidate, 'utf8');
                          const html = await renderJavaViewerHtml(source, {
                            fileName: path.basename(javaCandidate),
                            relPath: javaRel,
                            rawHref: encodeSitePath(`/${javaRel}`),
                            backHref: resolveBackHref(contentRoot, javaCandidate),
                          });
                          res.setHeader('Content-Type', 'text/html; charset=utf-8');
                          res.end(html);
                          return;
                        } catch (err) {
                          return next(err);
                        }
                      }
                    }

                    const candidate = path.resolve(contentRoot, decoded);
                    if (!candidate.startsWith(contentRoot + path.sep)) return next();
                    if (!fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) return next();
                    if (!isAssetFile(path.basename(candidate))) return next();

                    const ext = path.extname(candidate).toLowerCase();
                    res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
                    fs.createReadStream(candidate).pipe(res);
                  });
                },
              },
            ],
          },
        });
      },
      'astro:build:done': async ({ dir }) => {
        const outDir = fileURLToPath(dir);
        try {
          for (const asset of walkAssets(contentRoot, contentRoot)) {
            const dest = path.join(outDir, asset.relPath);
            fs.mkdirSync(path.dirname(dest), { recursive: true });
            fs.copyFileSync(asset.fullPath, dest);

            if (path.extname(asset.fullPath).toLowerCase() === '.java') {
              const source = fs.readFileSync(asset.fullPath, 'utf8');
              const html = await renderJavaViewerHtml(source, {
                fileName: path.basename(asset.fullPath),
                relPath: asset.relPath,
                rawHref: encodeSitePath(`/${asset.relPath}`),
                backHref: resolveBackHref(contentRoot, asset.fullPath),
              });
              fs.writeFileSync(`${dest}.html`, html, 'utf8');
            }
          }
        } finally {
          await disposeJavaHighlighter();
        }
      },
    },
  };
}

function splitUrlParts(url) {
  const idx = url.search(/[?#]/);
  return idx === -1 ? [url, ''] : [url.slice(0, idx), url.slice(idx)];
}

function safeDecodePath(rawPath) {
  try {
    return decodeURIComponent(rawPath);
  } catch {
    return rawPath;
  }
}

function encodeSitePath(sitePath) {
  return sitePath
    .split('/')
    .map((seg, i) => (i === 0 ? seg : encodeURIComponent(seg)))
    .join('/');
}

function rewriteRelativeUrl(url, relDir) {
  if (!url || typeof url !== 'string') return url;
  if (
    url.startsWith('/') ||
    url.startsWith('#') ||
    url.startsWith('data:') ||
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(url)
  ) {
    return url;
  }

  // Only rewrite links targeting non-Markdown files (or explicit ./ relative assets)
  const [rawPath, suffix] = splitUrlParts(url);
  const decodedPath = safeDecodePath(rawPath);
  const ext = path.extname(decodedPath).toLowerCase();
  if (CONTENT_EXTS.has(ext) || (!ext && !rawPath.startsWith('./') && !rawPath.startsWith('../'))) {
    return url;
  }

  const normalizedPath = path.posix.normalize(path.posix.join('/', relDir, rawPath));
  return `${normalizedPath}${suffix}`;
}

function linkText(node) {
  if (!node) return '';
  if (typeof node.value === 'string') return node.value;
  if (Array.isArray(node.children)) return node.children.map(linkText).join('');
  return '';
}

function setLinkProps(node, props) {
  node.data = {
    ...node.data,
    hProperties: {
      ...(node.data?.hProperties || {}),
      ...props,
    },
  };
}

function contentAssetExists(contentRoot, siteUrlPath) {
  if (!siteUrlPath.startsWith('/') || siteUrlPath.startsWith('//')) return false;
  const candidate = path.resolve(contentRoot, siteUrlPath.slice(1));
  return candidate.startsWith(contentRoot + path.sep) && fs.existsSync(candidate) && fs.statSync(candidate).isFile();
}

/**
 * 문단에 홀로 놓인 `![설명](./그림.html "높이")` → 본문 그림 틀(.viz-plate).
 * 원본 HTML은 지금 읽는 기사일 때만 실행되고(src/lib/spread.ts), 높이는 내용에 맞춰 자동.
 * 따옴표 안에 '480'(px) 또는 '4:3'(비율)을 쓰면 그 크기로 고정.
 */
const HTML_RE = /\.html?(?:[?#].*)?$/i;
const SVG_RE = /\.svg(?:[?#].*)?$/i;
const h = (tagName, properties = {}, children = []) => ({ type: 'element', tagName, properties, children });
const t = (value) => ({ type: 'text', value });

function namespaceSvgIds(svgText, prefix) {
  return svgText
    .replace(/\bid=(["'])([^"']+)\1/g, (_, q, id) => `id=${q}${prefix}${id}${q}`)
    .replace(/\burl\((["']?)#([^)"'\s]+)\1\)/g, (_, q, id) => `url(${q}#${prefix}${id}${q})`)
    .replace(/\b(xlink:)?href=(["'])#([^"']+)\2/g, (_, xl, q, id) => `${xl || ''}href=${q}#${prefix}${id}${q}`);
}

function vizSvgNode(img, contentRoot, isMdx) {
  const src = img.url;
  const label = img.alt || '';
  const size = (img.title || '').trim();
  const [rawPath] = splitUrlParts(src);
  const decodedPath =
    rawPath.startsWith('/') && !rawPath.startsWith('//') ? path.posix.normalize(safeDecodePath(rawPath)) : '';
  if (!decodedPath || !contentAssetExists(contentRoot, decodedPath)) return null;

  const maxStyle = /^\d+(?:px)?$/.test(size) ? ` style="max-width:${parseInt(size, 10)}px;margin:0 auto"` : '';
  if (isMdx) {
    const frameProps = { className: ['viz-svg-frame'] };
    const imgProps = { src, alt: label, style: 'display:block;width:100%;height:auto;margin:0 auto' };
    if (/^\d+(?:px)?$/.test(size)) {
      imgProps.style = `display:block;width:100%;max-width:${parseInt(size, 10)}px;height:auto;margin:0 auto`;
    }
    return {
      type: 'vizFigure',
      data: {
        hName: 'figure',
        hProperties: { className: ['viz-plate', 'viz-svg-plate'] },
        hChildren: [
          h('div', frameProps, [h('img', imgProps)]),
          h('figcaption', { className: ['viz-cap'] }, [
            h('span', { className: ['viz-no'] }),
            h('span', { className: ['viz-t'] }, [t(label)]),
            h('a', { href: src, target: '_blank', rel: ['noreferrer'] }, [t('새 창 ↗')]),
          ]),
        ],
      },
    };
  }

  const candidate = path.resolve(contentRoot, decodedPath.slice(1));
  let svg = fs.readFileSync(candidate, 'utf8').trim();
  svg = svg
    .replace(/^\s*<\?xml[\s\S]*?\?>\s*/i, '')
    .replace(/^\s*<!DOCTYPE[\s\S]*?>\s*/i, '')
    .trim();
  const hash = crypto.createHash('sha1').update(decodedPath).digest('hex').slice(0, 6);
  svg = namespaceSvgIds(svg, `s_${hash}_`);

  const inner = maxStyle ? `<div${maxStyle}>${svg}</div>` : svg;
  return {
    type: 'html',
    value: `<figure class="viz-plate viz-svg-plate"><div class="viz-svg-frame">${inner}</div><figcaption class="viz-cap"><span class="viz-no"></span><span class="viz-t">${escapeHtml(label)}</span><a href="${escapeHtml(src)}" target="_blank" rel="noreferrer">새 창 ↗</a></figcaption></figure>`,
  };
}

function vizNode(img) {
  const src = img.url;
  const label = img.alt || '';
  const size = (img.title || '').trim();
  const frameProps = { className: ['viz-frame'] };
  if (/^\d+(?:px)?$/.test(size)) {
    frameProps.style = `height:${parseInt(size, 10)}px`;
    frameProps.dataFixed = '';
  } else if (/^\d+(?:\.\d+)?\s*[:/]\s*\d+(?:\.\d+)?$/.test(size)) {
    frameProps.style = `aspect-ratio:${size.replace(':', '/')}`;
    frameProps.dataFixed = '';
  }
  const file = decodeURIComponent(src.split(/[?#]/)[0].split('/').pop() || '');
  return {
    type: 'vizFigure',
    data: {
      hName: 'figure',
      hProperties: { className: ['viz-plate'] },
      hChildren: [
        h('div', frameProps, [
          h('div', { className: ['viz-poster'], ariaHidden: 'true' }, [h('span', {}, [t('그림')]), h('b', {}, [t(label || file)])]),
          h('iframe', { dataSrc: src, title: label || file }),
          h('noscript', {}, [h('iframe', { src, title: label || file, loading: 'lazy' })]),
        ]),
        h('figcaption', { className: ['viz-cap'] }, [
          h('span', { className: ['viz-no'] }),
          h('span', { className: ['viz-t'] }, [t(label)]),
          h('a', { href: src, target: '_blank', rel: ['noreferrer'] }, [t('새 창 ↗')]),
        ]),
      ],
    },
  };
}

function embedFigures(node, contentRoot, isMdx) {
  if (!Array.isArray(node.children)) return;
  node.children = node.children.map((c) => {
    if (c.type === 'paragraph') {
      const kids = c.children.filter((k) => !(k.type === 'text' && !k.value.trim()));
      if (kids.length === 1 && kids[0].type === 'image') {
        const url = kids[0].url || '';
        if (HTML_RE.test(url)) return vizNode(kids[0]);
        if (SVG_RE.test(url)) {
          const svgFig = vizSvgNode(kids[0], contentRoot, isMdx);
          if (svgFig) return svgFig;
        }
      }
    }
    embedFigures(c, contentRoot, isMdx);
    return c;
  });
}

function visitTree(node, fn) {
  fn(node);
  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      visitTree(child, fn);
    }
  }
}

/**
 * Remark plugin that rewrites relative asset references (e.g. `./notes.pdf`, `slide.html`)
 * inside `src/content/**` to their canonical served URL (`/archive/<course>/notes.pdf`).
 */
export function remarkContentAssets() {
  const contentRoot = path.resolve(process.cwd(), 'src', 'content');

  return (tree, file) => {
    const filePath = file?.history?.[0];
    if (!filePath) return;

    const resolved = path.resolve(filePath);
    if (!resolved.startsWith(contentRoot + path.sep)) return;

    const relDir = path.dirname(path.relative(contentRoot, resolved)).split(path.sep).join('/');

    visitTree(tree, (node) => {
      if ((node.type === 'link' || node.type === 'image') && typeof node.url === 'string') {
        const rewritten = rewriteRelativeUrl(node.url, relDir);
        const [rewrittenPath, suffix] = splitUrlParts(rewritten);
        const decodedPath = rewrittenPath.startsWith('/') && !rewrittenPath.startsWith('//')
          ? path.posix.normalize(safeDecodePath(rewrittenPath))
          : '';
        const ext = path.extname(decodedPath || rewrittenPath).toLowerCase();

        if (node.type === 'link' && decodedPath && contentAssetExists(contentRoot, decodedPath)) {
          const canonicalBase = encodeSitePath(decodedPath);
          if (ext === '.java') {
            if (linkText(node).includes('다운로드')) {
              node.url = `${canonicalBase}${suffix}`;
              setLinkProps(node, {
                download: path.basename(decodedPath),
                dataAstroPrefetch: 'false',
              });
            } else {
              node.url = `${canonicalBase}.html${suffix}`;
              setLinkProps(node, { dataAstroReload: '' });
            }
          } else if (ext === '.zip' || ext === '.c' || ext === '.py') {
            node.url = `${canonicalBase}${suffix}`;
            setLinkProps(node, {
              download: path.basename(decodedPath),
              dataAstroPrefetch: 'false',
            });
          } else if (ext === '.pdf') {
            node.url = `${canonicalBase}${suffix}`;
            setLinkProps(node, { dataAstroPrefetch: 'false' });
          } else if (ext === '.html' || ext === '.htm') {
            node.url = `${canonicalBase}${suffix}`;
            setLinkProps(node, { dataAstroReload: '' });
          } else {
            node.url = rewritten;
          }
        } else {
          node.url = rewritten;
        }
      }

      if (
        (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') &&
        Array.isArray(node.attributes)
      ) {
        for (const attr of node.attributes) {
          if (
            attr?.type === 'mdxJsxAttribute' &&
            (attr.name === 'src' || attr.name === 'href' || attr.name === 'standaloneUrl') &&
            typeof attr.value === 'string'
          ) {
            attr.value = rewriteRelativeUrl(attr.value, relDir);
          }
        }
      }
    });
    const isMdx = resolved.toLowerCase().endsWith('.mdx');
    embedFigures(tree, contentRoot, isMdx);
  };
}

function hasClassName(node, token) {
  const cls = node?.properties?.className ?? node?.properties?.class;
  if (Array.isArray(cls)) return cls.includes(token);
  if (typeof cls === 'string') return cls.split(/\s+/).includes(token);
  return false;
}

/**
 * 빌드 시 Shiki <pre class="astro-code"> 블록을 .code-block + .code-bar(언어 배지·복사 버튼·live status)로
 * 감싸, 런타임 앵커 점프나 뒤로 가기 스크롤 복원 시 레이아웃 밀림이 생기지 않도록 합니다.
 */
export function rehypeCodeBlocks() {
  return (tree) => {
    const wrap = (parent) => {
      if (!Array.isArray(parent.children)) return;
      for (let i = 0; i < parent.children.length; i++) {
        const child = parent.children[i];
        if (!child || child.type !== 'element') continue;
        const isShikiPre = child.tagName === 'pre' && hasClassName(child, 'astro-code');
        const alreadyWrapped = parent.tagName === 'div' && hasClassName(parent, 'code-block');

        if (isShikiPre && !alreadyWrapped) {
          const rawLang = String(child.properties?.dataLanguage ?? child.properties?.['data-language'] ?? 'plaintext')
            .trim()
            .toLowerCase();
          const label = LANG_LABELS[rawLang] ?? (rawLang ? rawLang.toUpperCase() : 'TEXT');
          parent.children[i] = h('div', { className: ['code-block'] }, [
            h('div', { className: ['code-bar'] }, [
              h('span', { className: ['code-lang'] }, [t(label)]),
              h('div', { className: ['code-actions'] }, [
                h('span', { className: ['code-status'], role: 'status', ariaLive: 'polite' }, []),
                h('button', { type: 'button', className: ['code-copy'], ariaLabel: `${label} 코드 복사` }, [t('복사')]),
              ]),
            ]),
            child,
          ]);
        } else {
          wrap(child);
        }
      }
    };
    wrap(tree);
  };
}
