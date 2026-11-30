import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const study = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/study' }),
  schema: z.object({
    title: z.string(),
    course: z.string().optional(),
    courseSlug: z.string().optional(),
    week: z.string().optional(),
    summary: z.string().default(''),
    updatedAt: z.coerce.date().default(() => new Date()),
    tags: z.array(z.string()).default([]),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    tagline: z.string().default(''),
    /** 프로젝트에서 맡은 역할 (예: '기획 · 백엔드') */
    role: z.string().optional(),
    /** 표지 이미지 — 프로젝트 폴더 기준 상대경로('./cover.png') 또는 URL. 없으면 하프톤 일러스트 자동 생성 */
    cover: z.string().optional(),
    status: z.enum(['IN PROGRESS', 'ACTIVE', 'SHIPPED', 'ARCHIVED']).default('IN PROGRESS'),
    period: z.string().default('진행 중'),
    stack: z.array(z.string()).default([]),
    repoUrl: z.string().optional(),
    slideUrl: z.string().optional(),
    docType: z.string().optional(),
    featured: z.boolean().default(true),
    order: z.number().default(99),
    updatedAt: z.coerce.date().optional(),
  }),
});

const logs = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/logs' }),
  schema: z.object({
    title: z.string(),
    category: z.string().default('DEV LOG'),
    summary: z.string().default(''),
    publishedAt: z.coerce.date().default(() => new Date()),
    tags: z.array(z.string()).default([]),
  }),
});

export const collections = { study, projects, logs };
