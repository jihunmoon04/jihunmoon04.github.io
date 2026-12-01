import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import remarkCjkFriendly from 'remark-cjk-friendly';
import rehypeKatex from 'rehype-katex';
import { contentAssetsIntegration, remarkContentAssets } from './src/lib/content-assets.mjs';

export default defineConfig({
  site: 'https://jihunmoon04.github.io',
  output: 'static',
  // 이웃한 면을 미리 받아 두어, 넘기자마자 면이 바뀌도록 (src/lib/pageturn.ts)
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  integrations: [contentAssetsIntegration(), react(), mdx()],
  markdown: {
    processor: unified({
      // 한글 바로 앞뒤의 **굵게**도 굵게 (CommonMark 규칙으로는 '**…)**이다'가 그대로 남음)
      remarkPlugins: [remarkCjkFriendly, remarkMath, remarkContentAssets],
      rehypePlugins: [rehypeKatex],
    }),
    shikiConfig: {
      themes: {
        light: 'min-light',
        dark: 'min-dark',
      },
    },
  },
});
