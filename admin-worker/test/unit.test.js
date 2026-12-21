import { test } from 'node:test';
import assert from 'node:assert/strict';
import { b64urlDecode, b64urlEncode, gitBlobSha, seal, timingSafeEqual, unseal, utf8 } from '../src/crypto.js';
import { assertWritable, classify, cleanPath } from '../src/paths.js';
import { sniffImage } from '../src/api.js';

test('gitBlobSha는 git hash-object와 같다', async () => {
  assert.equal(await gitBlobSha(utf8('hello\n')), 'ce013625030ba8dba906f756967f9e9ca394464a');
  assert.equal(await gitBlobSha(new Uint8Array()), 'e69de29bb2d1d6434b8b29ae775ad8c2e48c5391');
});

test('seal/unseal: 왕복, 용도 분리, 위조·만료 거부', async () => {
  const secret = 's'.repeat(40);
  const t = await seal(secret, 'a', { x: 1, exp: Date.now() + 1000 });
  assert.deepEqual((await unseal(secret, 'a', t)).x, 1);
  assert.equal(await unseal(secret, 'b', t), null);
  assert.equal(await unseal('t'.repeat(40), 'a', t), null);
  assert.equal(await unseal(secret, 'a', t.slice(0, -1) + (t.endsWith('A') ? 'B' : 'A')), null);
  assert.equal(await unseal(secret, 'a', await seal(secret, 'a', { exp: Date.now() - 1 })), null);
  assert.equal(await unseal(secret, 'a', await seal(secret, 'a', { noexp: true })), null);
  assert.equal(await unseal(secret, 'a', 'garbage'), null);
  assert.equal(await unseal(secret, 'a', 'v1.' + 'A'.repeat(9000)), null);
});

test('base64url, timingSafeEqual', () => {
  const bytes = new Uint8Array([0, 251, 255, 1, 2]);
  assert.deepEqual([...b64urlDecode(b64urlEncode(bytes))], [...bytes]);
  assert.throws(() => b64urlDecode('a+b/'));
  assert.equal(timingSafeEqual('abc', 'abc'), true);
  assert.equal(timingSafeEqual('abc', 'abd'), false);
  assert.equal(timingSafeEqual('abc', 'abcd'), false);
  assert.equal(timingSafeEqual(undefined, 'a'), false);
});

test('경로 분류', () => {
  assert.equal(classify('src/content/posts/a.md').kind, 'content');
  assert.equal(classify('src/content/posts/a/index.mdx').kind, 'content');
  assert.equal(classify('src/content/posts/_template.md').kind, 'content');
  assert.equal(classify('src/content/archive/c/_course.json').kind, 'meta');
  assert.equal(classify('src/content/posts/_course.json').kind, 'other');
  assert.equal(classify('src/content/posts/a/figures/b.WEBP').kind, 'image');
  assert.equal(classify('src/content/posts/a/figures/b.svg').kind, 'svg');
  assert.equal(classify('src/content/series.json').kind, 'series');
  assert.equal(classify('src/content/archive/c/x.pdf').kind, 'other');
  assert.equal(classify('src/content/logs/a.md').kind, 'outside');
  assert.equal(classify('src/content/한글 폴더/글.md').kind, 'outside');
  assert.equal(classify('src/content/posts/한글 글.md').kind, 'content');
  for (const bad of ['', '/a', 'a//b', 'a/../b', './a', 'a/.git/config', 'a\\b', 'a/b ', 'a/b.', 'a/<b>', 'x'.repeat(301)]) {
    assert.throws(() => cleanPath(bad), undefined, bad);
  }
  assert.throws(() => assertWritable('src/content/posts/a.png', 'put', 'text'));
  assert.throws(() => assertWritable('src/content/posts/a.md', 'put', 'blob'));
  assert.doesNotThrow(() => assertWritable('src/content/posts/a.png', 'delete'));
  assert.throws(() => assertWritable('src/content/posts/a.pdf', 'delete'));
});

test('그림 형식 판별', () => {
  const b = (...xs) => new Uint8Array([...xs, ...new Array(16).fill(0)]);
  assert.equal(sniffImage(b(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)), 'image/png');
  assert.equal(sniffImage(b(0xff, 0xd8, 0xff, 0xe0)), 'image/jpeg');
  assert.equal(sniffImage(b(0x47, 0x49, 0x46, 0x38, 0x39, 0x61)), 'image/gif');
  assert.equal(sniffImage(b(0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50)), 'image/webp');
  assert.equal(sniffImage(b(0, 0, 0, 0x1c, 0x66, 0x74, 0x79, 0x70, 0x61, 0x76, 0x69, 0x66)), 'image/avif');
  assert.equal(sniffImage(utf8('<svg xmlns="http://www.w3.org/2000/svg">')), null);
  assert.equal(sniffImage(utf8('<!doctype html><script>')), null);
});
