import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { buildSearchIndex } from '../lib/search-index';

export const GET: APIRoute = async () => {
  const entries = await getCollection('lessons');
  const lessons = entries.map((entry) => ({
    slug: entry.id,
    title: entry.data.title,
    summary: entry.data.summary,
    objectives: entry.data.objectives,
    checks: entry.data.checks,
    body: entry.body ?? '',
  }));
  const index = buildSearchIndex(lessons);
  return new Response(JSON.stringify(index), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
