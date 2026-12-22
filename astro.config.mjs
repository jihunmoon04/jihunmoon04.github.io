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
const FILE_REDIRECTS = {
  'digital-logic/half-adder': 'digital-logic/04-combinational/adders',
  'digital-logic/karnaugh-map': 'digital-logic/03-minimization/karnaugh-map',
  'digital-logic/msi-combinational': 'digital-logic/04-combinational/bcd-adder',
  'digital-logic/flip-flops': 'digital-logic/05-flip-flops/edge-triggered',
  'digital-logic/counters': 'digital-logic/06-counters/binary-counters',
  'digital-logic/04-combinational-msi/03-bcd-comparator-msi': 'digital-logic/04-combinational/bcd-adder',
  'digital-logic/04-combinational-msi/04-pld-prom-pla-pal': 'digital-logic/04-combinational/programmable-logic',
  'digital-logic/05-latches-and-flipflops/01-latches-and-timing': 'digital-logic/05-flip-flops/latches',
  'digital-logic/05-latches-and-flipflops/02-flipflops': 'digital-logic/05-flip-flops/edge-triggered',
  'digital-logic/05-latches-and-flipflops/03-registers-and-shift': 'digital-logic/05-flip-flops/registers',
  'digital-logic/06-counters-and-fsm/03-synchronous-fsm-analysis': 'digital-logic/07-sequential/analysis',
};

// 디지털 회로개론을 일곱 단원으로 다시 쓰면서 바뀐 주소 (2026-12-23). /study/…와 /archive/… 양쪽을 모두 이어 줌
const DIGITAL_MOVED = {
  '04-combinational-msi/01-adders-and-subtractors': '04-combinational/adders',
  '04-combinational-msi/02-carry-lookahead': '04-combinational/carry-lookahead',
  '04-combinational-msi/03-bcd-and-comparator': '04-combinational/bcd-adder',
  '04-combinational-msi/04-decoders-and-encoders': '04-combinational/decoder',
  '04-combinational-msi/05-multiplexers': '04-combinational/multiplexer',
  '04-combinational-msi/06-pld-prom-pla-pal': '04-combinational/programmable-logic',
  '05-latches-and-flipflops/01-bistable-and-latches': '05-flip-flops/latches',
  '05-latches-and-flipflops/02-latch-timing': '05-flip-flops/latch-timing',
  '05-latches-and-flipflops/03-master-slave-ff': '05-flip-flops/master-slave',
  '05-latches-and-flipflops/04-edge-triggered-ff': '05-flip-flops/edge-triggered',
  '05-latches-and-flipflops/05-registers-and-shift': '05-flip-flops/registers',
  '06-counters-and-fsm/01-counters': '06-counters/binary-counters',
  '06-counters-and-fsm/02-special-counters': '06-counters/shift-counters',
  '06-counters-and-fsm/03-fsm-models-and-analysis': '07-sequential/analysis',
  '06-counters-and-fsm/04-fsm-behavior-and-false-outputs': '07-sequential/false-outputs',
  '06-counters-and-fsm/05-fsm-synthesis-and-reduction': '07-sequential/state-reduction',
  '06-counters-and-fsm/06-state-assignment-and-excitation': '07-sequential/state-assignment',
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

// 알고리즘 아카이브를 여섯 단원으로 다시 쓰면서 바뀐 주소 (2026-12-22). /study/…와 /archive/… 양쪽을 모두 이어 줌
const ALGORITHMS_MOVED = {
  '04-dp/01-foundations/dp-overview': '02-dp/design',
  '04-dp/01-foundations/world-series': '02-dp/design',
  '04-dp/01-foundations/grid-dp': '02-dp/grid-paths',
  '04-dp/01-foundations/checkerboard': '02-dp/grid-paths',
  '04-dp/01-foundations/matrix-chain': '02-dp/interval-dp',
  '04-dp/02-sequences/minimal-triangulation': '02-dp/interval-dp',
  '04-dp/02-sequences/lcs': '02-dp/sequence-alignment',
  '04-dp/02-sequences/gapped-alignment': '02-dp/sequence-alignment',
  '04-dp/02-sequences/lis': '02-dp/ending-position',
  '04-dp/03-knapsack/knapsack-01': '02-dp/knapsack',
  '04-dp/03-knapsack/subset-sum': '02-dp/knapsack',
  '04-dp/03-knapsack/knapsack-variants': '06-complexity/reductions',
  '05-greedy/01-basics/greedy-overview': '03-greedy/exchange-argument',
  '05-greedy/01-basics/fractional-knapsack': '03-greedy/exchange-argument',
  '05-greedy/01-basics/huffman': '03-greedy/huffman',
  '05-greedy/01-basics/interval-selection': '03-greedy/scheduling',
  '05-greedy/02-scheduling/min-total-time': '03-greedy/scheduling',
  '05-greedy/02-scheduling/min-lateness': '03-greedy/scheduling',
  '05-greedy/02-scheduling/deadline-scheduling': '03-greedy/deadline-scheduling',
  '05-greedy/02-scheduling/deadline-disjoint-sets': '03-greedy/deadline-scheduling',
  '05-greedy/02-scheduling/disjoint-sets': '05-mst/kruskal',
  '06-graphs/01-search-and-all-pairs/graph-overview': '04-graphs/representation',
  '06-graphs/01-search-and-all-pairs/graph-representation': '04-graphs/representation',
  '06-graphs/01-search-and-all-pairs/bfs': '04-graphs/bfs',
  '06-graphs/01-search-and-all-pairs/dfs': '04-graphs/dfs',
  '06-graphs/01-search-and-all-pairs/floyd-warshall': '04-graphs/floyd-warshall',
  '06-graphs/02-mst-and-shortest-paths/dijkstra': '04-graphs/dijkstra',
  '06-graphs/02-mst-and-shortest-paths/mst-cut-property': '05-mst/cut-property',
  '06-graphs/02-mst-and-shortest-paths/kruskal': '05-mst/kruskal',
  '06-graphs/02-mst-and-shortest-paths/prim': '05-mst/prim',
};
// 그 전에 한 번 더 옮긴 단원 폴더의 주소 (2026-12-01). /study/…에만 있었음
const ALGORITHMS_OLD_UNITS = {
  '04-dp-foundations': '04-dp/01-foundations',
  '04-dp-sequences': '04-dp/02-sequences',
  '04-dp-knapsack': '04-dp/03-knapsack',
  '05-greedy-basics': '05-greedy/01-basics',
  '05-greedy-scheduling': '05-greedy/02-scheduling',
};

const archiveRoot = new URL('./src/content/archive/', import.meta.url);
/** 아카이브의 모든 노트 주소 ('algorithms/02-dp/grid-paths') */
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
  // 신문판 사이트 기록은 2026-12-23에 내렸다. 옛 주소는 아카이브 첫 화면으로 보낸다.
  '/logs': '/archive',
  '/logs/2026-11-site-architecture': '/archive',
  '/study/site-log': '/archive',
  '/study/site-log/2026-11-site-architecture': '/archive',
  '/archive/site-log': '/archive',
  '/archive/site-log/2026-11-site-architecture': '/archive',
  ...Object.fromEntries(courses.map((c) => [`/study/${c}`, `/archive/${c}`])),
  ...Object.fromEntries(slugs.map((s) => [`/study/${s}`, `/archive/${s}`])),
  ...Object.fromEntries(
    Object.entries(ALGORITHMS_MOVED).flatMap(([from, to]) =>
      ['study', 'archive'].map((root) => [`/${root}/algorithms/${from}`, `/archive/algorithms/${to}`])
    )
  ),
  ...Object.fromEntries(
    Object.entries(ALGORITHMS_OLD_UNITS).flatMap(([old, unit]) =>
      Object.entries(ALGORITHMS_MOVED)
        .filter(([from]) => from.startsWith(`${unit}/`))
        .map(([from, to]) => [`/study/algorithms/${old}/${from.slice(unit.length + 1)}`, `/archive/algorithms/${to}`])
    )
  ),
  ...Object.fromEntries(
    Object.entries(DIGITAL_MOVED).flatMap(([from, to]) =>
      ['study', 'archive'].map((root) => [`/${root}/digital-logic/${from}`, `/archive/digital-logic/${to}`])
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
