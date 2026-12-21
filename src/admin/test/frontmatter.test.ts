/**
 * frontmatter 보존 편집 검증 — 저장소의 실제 글·노트·프로젝트 파일 전부로 왕복 확인한다.
 *   node --test src/admin/test/
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { joinDoc, parseFm, setField, setFields, splitDoc } from '../lib/frontmatter.ts';

const root = path.resolve(import.meta.dirname, '..', '..', 'content');
function contentFiles(dir = root): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return contentFiles(full);
    return /\.mdx?$/.test(e.name) ? [full] : [];
  });
}
const files = ['posts', 'projects', 'archive'].flatMap((s) => contentFiles(path.join(root, s)));

const changedLines = (a: string, b: string) => {
  const la = a.split('\n');
  const lb = b.split('\n');
  const out: string[] = [];
  for (let i = 0; i < Math.max(la.length, lb.length); i++) if (la[i] !== lb[i]) out.push(`${la[i] ?? '∅'} → ${lb[i] ?? '∅'}`);
  return out;
};

test(`실제 콘텐츠 ${files.length}개: 나눴다 붙이면 바이트가 같다`, () => {
  assert.ok(files.length > 50);
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    assert.equal(joinDoc(splitDoc(src)), src, f);
  }
});

test('실제 콘텐츠: frontmatter를 모두 읽을 수 있다', () => {
  for (const f of files) {
    const d = splitDoc(fs.readFileSync(f, 'utf8'));
    const p = parseFm(d.fm);
    assert.ok(p.ok, `${f}: ${p.errors.join(', ')}`);
    assert.equal(typeof p.data.title, 'string', f);
  }
});

test('실제 콘텐츠: 값 하나를 바꾸면 그 줄만 바뀌고, 모르는 필드는 그대로', () => {
  for (const f of files) {
    const d = splitDoc(fs.readFileSync(f, 'utf8'));
    const before = parseFm(d.fm).data;
    // 같은 값 → 글자 그대로
    assert.equal(setFields(d.fm, { title: before.title }), d.fm, f);
    // 제목 변경 → 한 줄만
    const t = setField(d.fm, 'title', "새 제목 — it's \"quoted\"");
    assert.equal(changedLines(d.fm, t).length, 1, `${f}\n${changedLines(d.fm, t).join('\n')}`);
    const after = parseFm(t).data;
    assert.equal(after.title, "새 제목 — it's \"quoted\"");
    for (const k of Object.keys(before)) if (k !== 'title') assert.deepEqual(after[k], before[k], `${f} ${k}`);
    // 태그 변경 (있는 경우) → 한 줄만
    if (Array.isArray(before.tags)) {
      const g = setField(d.fm, 'tags', ['가', "b'c"]);
      assert.equal(changedLines(d.fm, g).length, 1, f);
      assert.deepEqual(parseFm(g).data.tags, ['가', "b'c"]);
    }
  }
});

test('새 키는 끝에 추가, 지우면 그 줄만 빠짐, 날짜는 따옴표 없이', () => {
  const fm = "title: '글'\n# 주석은 남는다\ncategory: 'SITE LOG'\ndate: 2026-12-20\ntags: ['a', 'b']";
  const added = setFields(fm, { draft: true, updatedAt: '2026-12-21' });
  assert.equal(added, `${fm}\ndraft: true\nupdatedAt: 2026-12-21`);
  const removed = setField(added, 'category', undefined);
  assert.equal(removed, "title: '글'\n# 주석은 남는다\ndate: 2026-12-20\ntags: ['a', 'b']\ndraft: true\nupdatedAt: 2026-12-21");
  const date = setFields(fm, { date: '2027-01-02' });
  assert.ok(date.includes('date: 2027-01-02\n'));
  const flipped = setFields(added, { draft: false });
  assert.ok(flipped.endsWith('draft: false\nupdatedAt: 2026-12-21'));
});

test('여러 줄 블록 목록은 문서 API로 다시 써도 다른 값·주석이 보존됨', () => {
  const fm = "title: 글\n# 태그\ntags:\n  - a\n  - b\nextra: { x: 1 }";
  const out = setField(fm, 'tags', ['c']);
  const p = parseFm(out);
  assert.deepEqual(p.data.tags, ['c']);
  assert.deepEqual(p.data.extra, { x: 1 });
  assert.ok(out.includes('# 태그'));
});

test('줄바꿈·특수문자가 든 값도 올바른 YAML로', () => {
  const fm = "title: '글'";
  for (const v of ['줄\n바꿈', 'a: b # c', '- dash', '{x}', "'", '"', 'yes', '123', '', '  공백  ']) {
    const out = setField(fm, 'summary', v);
    assert.equal(parseFm(out).data.summary, v, JSON.stringify(v));
  }
});

test('CRLF 파일은 CRLF로, BOM은 그대로', () => {
  const src = '﻿---\r\ntitle: a\r\n---\r\n\r\n본문\r\n';
  const d = splitDoc(src);
  assert.equal(d.fm, 'title: a');
  assert.equal(d.body, '\n본문\n');
  assert.equal(joinDoc(d), src);
  assert.equal(joinDoc({ ...d, fm: setField(d.fm, 'title', 'b') }), '﻿---\r\ntitle: b\r\n---\r\n\r\n본문\r\n');
});

test('frontmatter가 없거나 비었거나 잘못된 경우', () => {
  assert.equal(splitDoc('# 제목만').hasFm, false);
  assert.equal(joinDoc(splitDoc('# 제목만\n')), '# 제목만\n');
  const empty = splitDoc('---\n---\n본문');
  assert.equal(empty.hasFm, true);
  assert.equal(joinDoc(empty), '---\n---\n본문');
  assert.equal(parseFm('title: [').ok, false);
  assert.equal(parseFm('- a\n- b').ok, false);
  assert.equal(parseFm('a: 1\na: 2').ok, false);
});
