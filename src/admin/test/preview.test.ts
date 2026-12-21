/**
 * 미리보기 렌더링 검증 — 실제 콘텐츠 전부가 오류 없이 그려지고, 위험한 HTML은 남지 않는지.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { preprocessMdx, renderMarkdown } from '../lib/markdown.ts';
import { splitDoc } from '../lib/frontmatter.ts';
import { entryId, pageUrl, resolveFromDoc, slugify, uniquePath, imageBaseName } from '../lib/paths.ts';
import { validate } from '../lib/schema.ts';

const contentRoot = path.resolve(import.meta.dirname, '..', '..', 'content');
const walk = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? walk(full) : /\.mdx?$/.test(e.name) ? [full] : [];
  });
const files = ['posts', 'projects', 'archive'].flatMap((s) => walk(path.join(contentRoot, s)));
const repoPath = (f: string) => path.relative(path.resolve(contentRoot, '..', '..'), f).split(path.sep).join('/');

const DANGER = /<script|<iframe|<object|<embed|\son[a-z]+\s*=|javascript:|srcdoc|<style/i;

test(`실제 콘텐츠 ${files.length}개를 오류 없이 미리보기, 위험 요소 없음`, async () => {
  let math = 0;
  let code = 0;
  for (const f of files) {
    const d = splitDoc(fs.readFileSync(f, 'utf8'));
    const r = await renderMarkdown(d.body, repoPath(f), f.endsWith('.mdx'));
    assert.ok(r.html.length > 0 || !d.body.trim(), f);
    assert.ok(!DANGER.test(r.html), `${f}: ${DANGER.exec(r.html)?.[0]}`);
    if (r.html.includes('class="katex"')) math++;
    if (r.html.includes('class="code-block"')) code++;
  }
  assert.ok(math > 10, `수식이 그려진 문서 ${math}`);
  assert.ok(code > 10, `코드 블록이 그려진 문서 ${code}`);
});

test('코드 구문 강조와 수식', async () => {
  const r = await renderMarkdown('$Q^+ = D$\n\n$$\nx^2\n$$\n\n```verilog\nalways @(posedge clk) state <= next;\n```\n\n```text\n평문\n```\n', 'src/content/posts/a.md', false);
  assert.match(r.html, /class="katex"/);
  assert.match(r.html, /katex-display/);
  assert.match(r.html, /class="astro-code[^"]*"[^>]*data-language="verilog"/);
  assert.match(r.html, /--shiki-dark/);
  assert.match(r.html, /<span class="code-lang">Verilog<\/span>/);
  assert.match(r.html, /data-language="text"/);
});

test('GFM 규칙: 물결 하나는 그대로, 둘은 취소선, 표·체크박스', async () => {
  const r = await renderMarkdown('1~8MB\n\n~~취소~~\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n- [x] 완료\n', 'src/content/posts/a.md', false);
  assert.ok(r.html.includes('1~8MB'));
  assert.ok(r.html.includes('<del>취소</del>'));
  assert.ok(r.html.includes('<table>'));
  assert.match(r.html, /<input[^>]*type="checkbox"[^>]*disabled/);
});

test('한글 바로 옆 **굵게** (remark-cjk-friendly)', async () => {
  const r = await renderMarkdown('**상태(state)**이다', 'src/content/posts/a.md', false);
  assert.ok(r.html.includes('<strong>상태(state)</strong>이다'), r.html);
});

test('위험한 HTML은 지운다', async () => {
  const payloads = [
    '<script>alert(1)</script>',
    '<img src=x onerror="alert(1)">',
    '<a href="javascript:alert(1)">x</a>',
    '<a href="java\tscript:alert(1)">x</a>',
    '<iframe src="https://evil.example"></iframe>',
    '<svg><script>alert(1)</script></svg>',
    '<div style="background:url(https://evil.example/x)">x</div>',
    '<form action="https://evil.example"><button>go</button></form>',
    '<object data="x"></object>',
    '<img src="data:text/html;base64,PHNjcmlwdD4=">',
    '<details open ontoggle=alert(1)><summary>s</summary>t</details>',
    '[x](javascript:alert(1))',
    '![x](javascript:alert(1))',
    '<meta http-equiv="refresh" content="0;url=https://evil.example">',
    '<base href="https://evil.example/">',
    '<math><mtext><table><mglyph><style><img src=x onerror=alert(1)>',
  ];
  for (const p of payloads) {
    const r = await renderMarkdown(p, 'src/content/posts/a.md', false);
    assert.ok(!DANGER.test(r.html) && !/<meta|<base|<form|evil\.example\/x/i.test(r.html), `${p}\n→ ${r.html}`);
  }
  const ok = await renderMarkdown('<details><summary>요약</summary>\n\n내용\n\n</details>', 'src/content/posts/a.md', false);
  assert.ok(ok.html.includes('<details>') && ok.html.includes('<summary>요약</summary>'));
});

test('MDX: import/export와 컴포넌트는 실행하지 않고 자리 표시', async () => {
  const src = [
    "import WebSlideDeck from '@/components/WebSlideDeck';",
    'export const meta = {',
    '  a: 1,',
    '};',
    '',
    '## 제목',
    '',
    '<WebSlideDeck',
    '  client:visible',
    "  slides={[{ title: '왜 }>를', body: \"a />\" }]}",
    '/>',
    '',
    '```mdx',
    '<NotAComponentInCode />',
    "import x from 'y'",
    '```',
    '',
    '<Callout type="note">',
    '안의 글',
    '</Callout>',
    '',
    '{/* 주석 */}',
    '끝',
  ].join('\n');
  const pre = preprocessMdx(src);
  assert.equal(pre.notes.esm, 2);
  assert.deepEqual(pre.notes.components, ['WebSlideDeck', 'Callout']);
  assert.ok(pre.text.includes('<NotAComponentInCode />'));
  assert.ok(pre.text.includes("import x from 'y'"));
  assert.equal(pre.text.split('\n').length, src.split('\n').length);
  const r = await renderMarkdown(src, 'src/content/projects/himari/index.mdx', true);
  assert.ok(r.html.includes('<h2>제목</h2>'));
  assert.ok(r.html.includes('끝'));
  assert.ok(!r.html.includes('주석'));
  assert.match(r.html, /MDX 컴포넌트 <code>&#x3C;WebSlideDeck><\/code>|MDX 컴포넌트 <code>&lt;WebSlideDeck&gt;<\/code>/);
});

test('상대 경로 그림·HTML 그림', async () => {
  const r = await renderMarkdown('![회로](./figures/a.png)\n\n![시뮬레이터](./figures/sim.html "480")\n\n![밖](../../../../pages/x.png)\n\n![웹](https://example.com/a.png)', 'src/content/archive/digital-logic/05/note.md', false);
  assert.match(r.html, /data-adm-src="src\/content\/archive\/digital-logic\/05\/figures\/a.png"/);
  assert.ok(r.html.includes('HTML 그림'));
  assert.ok(!r.html.includes('sim.html"'));
  assert.ok(r.html.includes('src="https://example.com/a.png"'));
});

test('경로 규칙: Astro와 같은 ID, 주소, 상대 경로 해석', () => {
  assert.equal(entryId('src/content/posts/first-post.md'), 'first-post');
  assert.equal(entryId('src/content/posts/my-post/index.md'), 'my-post');
  assert.equal(entryId('src/content/archive/algorithms/04-dp/01-foundations/grid-dp.md'), 'algorithms/04-dp/01-foundations/grid-dp');
  assert.equal(entryId('src/content/projects/himari/index.mdx'), 'himari');
  assert.equal(entryId('src/content/posts/Hello World.md'), 'hello-world');
  assert.equal(entryId('src/content/posts/a.md', { slug: 'custom' }), 'custom');
  assert.equal(pageUrl('src/content/posts/_template.md'), null);
  assert.equal(pageUrl('src/content/archive/java/01/x.md'), '/archive/java/01/x');
  assert.equal(resolveFromDoc('src/content/posts/a/index.md', './figures/b.png'), 'src/content/posts/a/figures/b.png');
  assert.equal(resolveFromDoc('src/content/posts/a.md', '/posts/figures/b.png'), 'src/content/posts/figures/b.png');
  assert.equal(resolveFromDoc('src/content/posts/a.md', '../../pages/x.png'), null);
  assert.equal(resolveFromDoc('src/content/posts/a.md', 'https://x/y.png'), null);
  assert.equal(slugify('Hello 세상! FSM  v2'), 'hello-fsm-v2');
  assert.equal(uniquePath('d', 'a', 'png', new Set(['d/a.png', 'd/a-2.png'])), 'd/a-3.png');
  assert.equal(imageBaseName('스크린샷.png', new Date(2026, 11, 21, 9, 5, 7)), 'image-20261221-090507');
  assert.equal(imageBaseName('My Diagram.PNG'), 'my-diagram');
});

test('스키마 검증: 빌드를 깨뜨리는 값은 오류', () => {
  const ctx = { series: [{ value: 'digital-logic', label: '디지털' }] };
  assert.deepEqual(validate('posts', { title: 'a', date: '2026-12-21', tags: ['x'] }, ctx).errors, []);
  assert.ok(validate('posts', { title: '', date: '2026-12-21' }, ctx).errors.length);
  assert.ok(validate('posts', { title: 'a', date: 'yesterday' }, ctx).errors.length);
  assert.ok(validate('posts', { title: 'a', date: '2026-12-21', series: 'nope' }, ctx).errors.length);
  assert.ok(validate('posts', { title: 'a', date: '2026-12-21', tags: 'x' }, ctx).errors.length);
  assert.ok(validate('posts', { title: 'a', date: '2026-12-21', backdrop: 'forest' }, ctx).errors.length);
  assert.ok(validate('posts', { title: 'a', date: '2026-12-21', draft: 'no' }, ctx).errors.length);
  assert.ok(validate('projects', { title: 'a', status: 'DONE' }, ctx).errors.length);
  assert.ok(validate('projects', { title: 'a', draft: 'false' }, ctx).errors.length);
  assert.deepEqual(validate('projects', { title: 'a', draft: true }, ctx).errors, []);
  assert.ok(validate('projects', { title: 'a', order: '1' }, ctx).errors.length);
  assert.ok(validate('archive', { title: 'a', week: 3 }, ctx).errors.length);
  assert.deepEqual(validate('archive', { title: 'a', week: '03', category: 'anything' }, ctx).errors, []);
  assert.ok(validate('posts', { title: 'a', date: '2026-12-21', summary: '' }, ctx, true).warnings.length);
});
