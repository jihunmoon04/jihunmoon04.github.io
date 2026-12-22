import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import remarkCjkFriendly from 'remark-cjk-friendly';
import rehypeKatex from 'rehype-katex';
import fs from 'node:fs';
import { contentAssetsIntegration, rehypeCodeBlocks, remarkContentAssets } from './src/lib/content-assets.mjs';
import { getShikiThemes } from './src/lib/shiki-themes.mjs';

const shikiThemes = await getShikiThemes();

// 예전 주소 → 새 주소. 신문판의 /study/…(학습 노트)와 /logs/…(기록)는 /archive/…로 옮김 (2026-12-20)
// 그 전에 옮긴 단원 폴더의 주소(2026-12-01)도 함께 이어 줌
const MOVED = {
  'algorithms/04-dp-foundations': 'algorithms/04-dp/01-foundations',
  'algorithms/04-dp-sequences': 'algorithms/04-dp/02-sequences',
  'algorithms/04-dp-knapsack': 'algorithms/04-dp/03-knapsack',
  'algorithms/05-greedy-basics': 'algorithms/05-greedy/01-basics',
  'algorithms/05-greedy-scheduling': 'algorithms/05-greedy/02-scheduling',
};
const FILE_REDIRECTS = {
  'digital-logic/half-adder': 'digital-logic/04-combinational-msi/01-adders-and-subtractors',
  'digital-logic/karnaugh-map': 'digital-logic/start',
  'digital-logic/msi-combinational': 'digital-logic/04-combinational-msi/03-bcd-and-comparator',
  'digital-logic/flip-flops': 'digital-logic/05-latches-and-flipflops/04-edge-triggered-ff',
  'digital-logic/counters': 'digital-logic/06-counters-and-fsm/01-counters',
  'digital-logic/04-combinational-msi/03-bcd-comparator-msi': 'digital-logic/04-combinational-msi/03-bcd-and-comparator',
  'digital-logic/04-combinational-msi/04-pld-prom-pla-pal': 'digital-logic/04-combinational-msi/06-pld-prom-pla-pal',
  'digital-logic/05-latches-and-flipflops/01-latches-and-timing': 'digital-logic/05-latches-and-flipflops/01-bistable-and-latches',
  'digital-logic/05-latches-and-flipflops/02-flipflops': 'digital-logic/05-latches-and-flipflops/04-edge-triggered-ff',
  'digital-logic/05-latches-and-flipflops/03-registers-and-shift': 'digital-logic/05-latches-and-flipflops/05-registers-and-shift',
  'digital-logic/06-counters-and-fsm/03-synchronous-fsm-analysis': 'digital-logic/06-counters-and-fsm/03-fsm-models-and-analysis',
};

// Java 아카이브를 여섯 단원으로 다시 쓰면서 바뀐 주소 (2026-12-22). /study/…와 /archive/… 양쪽을 모두 이어 줌
const JAVA_MOVED = {
  '05-awt/01-frame-and-paint': '03-awt/frame-and-paint',
  '05-awt/02-shapes-color-and-text': '03-awt/frame-and-paint',
  '05-awt/03-images-insets-and-xor': '03-awt/frame-and-paint',
  '05-awt/04-panels-and-layouts': '03-awt/layouts',
  '06-awt-events/01-delegation-and-listeners': '03-awt/events',
  '06-awt-events/02-keyboard-and-mouse': '03-awt/events',
  '06-awt-events/03-button-choice-and-canvas': '03-awt/events',
  '06-awt-events/04-text-components-and-lists': '03-awt/events',
  '06-awt-events/05-dialogs-and-scrollbars': '03-awt/events',
  '06-awt-events/06-menus-and-printing': '03-awt/events',
  '07-threads/01-exceptions-and-input': '04-threads/exceptions',
  '07-threads/02-threads-states-and-priority': '04-threads/start-and-run',
  '07-threads/03-timers-calendar-and-daemons': '04-threads/start-and-run',
  '09-java-io/01-files-and-directories': '05-io-network/streams',
  '09-java-io/02-character-streams': '05-io-network/streams',
  '09-java-io/03-byte-streams': '05-io-network/streams',
  '09-java-io/04-data-streams': '05-io-network/streams',
  '10-java-networking/01-addresses-and-urls': '05-io-network/tcp-sockets',
  '10-java-networking/02-tcp-sockets': '05-io-network/tcp-sockets',
  '10-java-networking/03-multithreaded-chat': '05-io-network/chat',
  '10-java-networking/04-java-security-and-signing': 'start',
};

const archiveRoot = new URL('./src/content/archive/', import.meta.url);
/** 아카이브의 모든 노트 주소 ('algorithms/04-dp/01-foundations/grid-dp') */
function archiveSlugs(dir = archiveRoot, prefix = '') {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.isDirectory()) return archiveSlugs(new URL(`${e.name}/`, dir), `${prefix}${e.name}/`);
    return /\.mdx?$/.test(e.name) ? [`${prefix}${e.name.replace(/\.mdx?$/, '')}`.replace(/\/index$/, '')] : [];
  });
}
const slugs = archiveSlugs();
const courses = fs.existsSync(archiveRoot)
  ? fs.readdirSync(archiveRoot, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)
  : [];

const redirects = {
  '/study': '/archive',
  '/logs': '/archive/site-log',
  ...Object.fromEntries(courses.map((c) => [`/study/${c}`, `/archive/${c}`])),
  ...Object.fromEntries(slugs.map((s) => [`/study/${s}`, `/archive/${s}`])),
  ...Object.fromEntries(
    slugs.filter((s) => s.startsWith('site-log/')).map((s) => [`/logs/${s.slice('site-log/'.length)}`, `/archive/${s}`])
  ),
  ...Object.fromEntries(
    Object.entries(MOVED).flatMap(([from, to]) =>
      slugs.filter((s) => s.startsWith(`${to}/`)).map((s) => [`/study/${from}/${s.slice(to.length + 1)}`, `/archive/${s}`])
    )
  ),
  ...Object.fromEntries(Object.entries(FILE_REDIRECTS).map(([from, to]) => [`/study/${from}`, `/archive/${to}`])),
  ...Object.fromEntries(
    Object.entries(JAVA_MOVED).flatMap(([from, to]) =>
      ['study', 'archive'].map((root) => [`/${root}/java/${from}`, `/archive/java/${to}`])
    )
  ),
};

export default defineConfig({
  site: 'https://jihunmoon04.github.io',
  output: 'static',
  redirects,
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  integrations: [contentAssetsIntegration(), react(), mdx()],
  markdown: {
    processor: unified({
      // 한글 바로 앞뒤의 **굵게**도 굵게 (CommonMark 규칙으로는 '**…)**이다'가 그대로 남음)
      // GFM은 직접 켬: 물결표 하나(~)는 범위 표시(1~8MB)로 두고, 취소선은 ~~두 개~~일 때만
      gfm: false,
      remarkPlugins: [[remarkGfm, { singleTilde: false }], remarkCjkFriendly, remarkMath, remarkContentAssets],
      rehypePlugins: [rehypeKatex, rehypeCodeBlocks],
    }),
    shikiConfig: {
      themes: {
        light: shikiThemes.light,
        dark: shikiThemes.dark,
      },
    },
  },
});
