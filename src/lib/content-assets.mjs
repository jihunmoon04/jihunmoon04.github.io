import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CONTENT_EXTS = new Set(['.md', '.mdx']);
const IGNORED_FILES = new Set(['_course.json', '_project.json', '_unit.json', '_part.json', '.DS_Store', 'Thumbs.db']);

const MIME_TYPES = {
  '.pdf': 'application/pdf',
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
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

function isAssetFile(fileName) {
  const ext = path.extname(fileName).toLowerCase();
  return !CONTENT_EXTS.has(ext) && !IGNORED_FILES.has(fileName) && !fileName.startsWith('.');
}

function walkAssets(dir, baseDir, results = []) {
  if (!fs.existsSync(dir)) return results;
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
                  server.middlewares.use((req, res, next) => {
                    const rawUrl = req.url?.split('?')[0];
                    if (!rawUrl || rawUrl === '/') return next();

                    let decoded;
                    try {
                      decoded = decodeURIComponent(rawUrl).replace(/^\/+/, '');
                    } catch {
                      return next();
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
      'astro:build:done': ({ dir }) => {
        const outDir = fileURLToPath(dir);
        for (const asset of walkAssets(contentRoot, contentRoot)) {
          const dest = path.join(outDir, asset.relPath);
          fs.mkdirSync(path.dirname(dest), { recursive: true });
          fs.copyFileSync(asset.fullPath, dest);
        }
      },
    },
  };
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
  const clean = url.split(/[?#]/)[0];
  const ext = path.extname(clean).toLowerCase();
  if (CONTENT_EXTS.has(ext) || (!ext && !url.startsWith('./') && !url.startsWith('../'))) {
    return url;
  }

  const normalized = path.posix.normalize(path.posix.join('/', relDir, url));
  return normalized;
}

/**
 * 문단에 홀로 놓인 `![설명](./그림.html "높이")` → 본문 그림 틀(.viz-plate).
 * 원본 HTML은 지금 읽는 기사일 때만 실행되고(src/lib/spread.ts), 높이는 내용에 맞춰 자동.
 * 따옴표 안에 '480'(px) 또는 '4:3'(비율)을 쓰면 그 크기로 고정.
 */
const HTML_RE = /\.html?(?:[?#].*)?$/i;
const h = (tagName, properties = {}, children = []) => ({ type: 'element', tagName, properties, children });
const t = (value) => ({ type: 'text', value });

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

function embedFigures(node) {
  if (!Array.isArray(node.children)) return;
  node.children = node.children.map((c) => {
    if (c.type === 'paragraph') {
      const kids = c.children.filter((k) => !(k.type === 'text' && !k.value.trim()));
      if (kids.length === 1 && kids[0].type === 'image' && HTML_RE.test(kids[0].url || '')) return vizNode(kids[0]);
    }
    embedFigures(c);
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
 * inside `src/content/**` to their canonical served URL (`/study/<course>/notes.pdf`).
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
        node.url = rewriteRelativeUrl(node.url, relDir);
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
    embedFigures(tree);
  };
}
