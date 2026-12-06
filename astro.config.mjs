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

// 옮긴 단원 폴더의 예전 주소 → 새 주소 (2026-12-01, 알고리즘 4·5장 단원을 장 폴더로 묶음). 예전 링크도 그 글로 감
const MOVED = {
  'algorithms/04-dp-foundations': 'algorithms/04-dp/01-foundations',
  'algorithms/04-dp-sequences': 'algorithms/04-dp/02-sequences',
  'algorithms/04-dp-knapsack': 'algorithms/04-dp/03-knapsack',
  'algorithms/05-greedy-basics': 'algorithms/05-greedy/01-basics',
  'algorithms/05-greedy-scheduling': 'algorithms/05-greedy/02-scheduling',
};
const FILE_REDIRECTS = {
  '/study/digital-logic/half-adder': '/study/digital-logic/04-combinational-msi/01-adders-and-subtractors',
  '/study/digital-logic/karnaugh-map': '/study/digital-logic/start',
  '/study/digital-logic/msi-combinational': '/study/digital-logic/04-combinational-msi/03-bcd-and-comparator',
  '/study/digital-logic/flip-flops': '/study/digital-logic/05-latches-and-flipflops/04-edge-triggered-ff',
  '/study/digital-logic/counters': '/study/digital-logic/06-counters-and-fsm/01-counters',
  '/study/digital-logic/04-combinational-msi/03-bcd-comparator-msi': '/study/digital-logic/04-combinational-msi/03-bcd-and-comparator',
  '/study/digital-logic/04-combinational-msi/04-pld-prom-pla-pal': '/study/digital-logic/04-combinational-msi/06-pld-prom-pla-pal',
  '/study/digital-logic/05-latches-and-flipflops/01-latches-and-timing': '/study/digital-logic/05-latches-and-flipflops/01-bistable-and-latches',
  '/study/digital-logic/05-latches-and-flipflops/02-flipflops': '/study/digital-logic/05-latches-and-flipflops/04-edge-triggered-ff',
  '/study/digital-logic/05-latches-and-flipflops/03-registers-and-shift': '/study/digital-logic/05-latches-and-flipflops/05-registers-and-shift',
  '/study/digital-logic/06-counters-and-fsm/03-synchronous-fsm-analysis': '/study/digital-logic/06-counters-and-fsm/03-fsm-models-and-analysis',
};

const redirects = {
  ...Object.fromEntries(
    Object.entries(MOVED).flatMap(([from, to]) => {
      const dir = new URL(`./src/content/study/${to}/`, import.meta.url);
      if (!fs.existsSync(dir)) return [];
      return fs
        .readdirSync(dir)
        .filter((f) => /\.mdx?$/.test(f))
        .map((f) => f.replace(/\.mdx?$/, ''))
        .map((slug) => [`/study/${from}/${slug}`, `/study/${to}/${slug}`]);
    })
  ),
  ...FILE_REDIRECTS,
};

export default defineConfig({
  site: 'https://jihunmoon04.github.io',
  output: 'static',
  redirects,
  // 이웃한 면을 미리 받아 두어, 넘기자마자 면이 바뀌도록 (src/lib/pageturn.ts)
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
