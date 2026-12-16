import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const lessons = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/lessons' }),
  schema: z.object({
    title: z.string(),
    moduleId: z.enum([
      'mechanics',
      'curvilinear',
      'energy-momentum',
      'electricity',
      'magnetism',
      'waves-optics',
      'thermal-modern',
      'experiments',
    ]),
    order: z.number().int().min(1).max(2),
    summary: z.string(),
    duration: z.number().int().positive(),
    level: z.enum(['基础', '中档', '压轴']),
    objectives: z.array(z.string()).min(2),
    checks: z.array(z.string()).min(2),
  }),
});

export const collections = { lessons };
