import { defineCollection, reference } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { backdropIds } from './lib/backdrops';

const backdrop = z.enum(backdropIds).optional();

/**
 * 글 — 직접 쓰는 블로그 글. `src/content/posts/<주소>.md` 또는 `src/content/posts/<주소>/index.md`
 * (그림을 같이 두려면 폴더로). `_`로 시작하는 파일은 무시합니다 (템플릿 등).
 */
const posts = defineCollection({
  loader: glob({ pattern: ['**/*.{md,mdx}', '!**/_*'], base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    backdrop,
    date: z.coerce.date(),
    /** 한두 문장 요약 — 목록과 검색 결과에 보임 */
    summary: z.string().default(''),
    /** src/content/series.json의 id (예: 'digital-logic') */
    series: reference('series').optional(),
    tags: z.array(z.string()).default([]),
    /** 목록 썸네일 — 글 폴더 기준 './cover.png' 또는 URL. 없으면 시리즈 색으로 자동 */
    cover: z.string().optional(),
    /** true면 `npm run dev`에서만 보이고 배포되지 않음 */
    draft: z.boolean().default(false),
  }),
});

/** 시리즈 — 글을 과목·주제별로 묶는 이름표 */
const series = defineCollection({
  loader: file('src/content/series.json'),
  schema: z.object({
    title: z.string(),
    backdrop,
    desc: z.string().default(''),
    order: z.number().default(99),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    draft: z.boolean().default(false),
    backdrop,
    tagline: z.string().default(''),
    /** 프로젝트에서 맡은 역할 (예: '기획 · 백엔드') */
    role: z.string().optional(),
    /** 대표 이미지 — 프로젝트 폴더 기준 './cover.png' 또는 URL */
    cover: z.string().optional(),
    status: z.enum(['IN PROGRESS', 'ACTIVE', 'SHIPPED', 'ARCHIVED']).default('IN PROGRESS'),
    period: z.string().default('진행 중'),
    stack: z.array(z.string()).default([]),
    repoUrl: z.string().optional(),
    demoUrl: z.string().optional(),
    slideUrl: z.string().optional(),
    docType: z.string().optional(),
    featured: z.boolean().default(true),
    order: z.number().default(99),
    updatedAt: z.coerce.date().optional(),
  }),
});

/** 아카이브 — 과목별 학습 노트 (과목 폴더 + `_course.json`, 단원 폴더 `_unit.json`, 장 폴더 `_part.json`) */
const archive = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/archive' }),
  schema: z.object({
    title: z.string(),
    backdrop,
    course: z.string().optional(),
    courseSlug: z.string().optional(),
    week: z.string().optional(),
    summary: z.string().default(''),
    updatedAt: z.coerce.date().default(() => new Date()),
    tags: z.array(z.string()).default([]),
  }),
});

export const collections = { posts, series, projects, archive };
