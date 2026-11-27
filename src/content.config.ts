import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const study = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/study' }),
  schema: z.object({
    title: z.string(),
    course: z.string(),
    courseSlug: z.enum(['digital-logic', 'algorithms', 'java']),
    week: z.string().optional(),
    summary: z.string(),
    updatedAt: z.coerce.date(),
    tags: z.array(z.string()).default([]),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    tagline: z.string(),
    status: z.enum(['IN PROGRESS', 'ACTIVE', 'SHIPPED', 'ARCHIVED']).default('IN PROGRESS'),
    period: z.string(),
    stack: z.array(z.string()).default([]),
    repoUrl: z.string().optional(),
    slideUrl: z.string().optional(),
    featured: z.boolean().default(true),
    order: z.number().default(99),
  }),
});

const logs = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/logs' }),
  schema: z.object({
    title: z.string(),
    category: z.string().default('DEV LOG'),
    summary: z.string(),
    publishedAt: z.coerce.date(),
    tags: z.array(z.string()).default([]),
  }),
});

export const collections = { study, projects, logs };
