export type SearchCategory = 'lesson' | 'formula' | 'question' | 'page';

export interface SearchItem {
  id: string;
  category: SearchCategory;
  title: string;
  subtitle: string;
  body: string;
  keywords: string[];
  url: string;
}

export interface SearchIndex {
  version: 1;
  items: SearchItem[];
}

export interface SearchHit {
  item: SearchItem;
  score: number;
  matchedIn: 'title' | 'subtitle' | 'keywords' | 'body';
}

export const SEARCH_CATEGORY_LABELS: Record<SearchCategory, string> = {
  lesson: '微课',
  formula: '公式',
  question: '题目',
  page: '页面',
};

export const SEARCH_CATEGORY_ORDER: SearchCategory[] = ['lesson', 'formula', 'question', 'page'];

export function normalizeSearchText(value: string): string {
  return (value ?? '').normalize('NFKC').toLowerCase();
}

/** 多关键词按空白切分，去重并保持顺序。 */
export function tokenizeQuery(query: string): string[] {
  const tokens = normalizeSearchText(query)
    .split(/\s+/)
    .map((token) => token.trim())
    .filter(Boolean);
  return Array.from(new Set(tokens));
}

export function isSearchIndex(value: unknown): value is SearchIndex {
  if (!value || typeof value !== 'object') return false;
  const index = value as Partial<SearchIndex>;
  return (
    index.version === 1 &&
    Array.isArray(index.items) &&
    index.items.every(
      (item) =>
        item &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.body === 'string' &&
        typeof item.url === 'string' &&
        typeof item.category === 'string',
    )
  );
}

function itemFields(item: SearchItem): {
  title: string;
  subtitle: string;
  keywords: string;
  body: string;
  all: string;
} {
  const title = normalizeSearchText(item.title);
  const subtitle = normalizeSearchText(item.subtitle);
  const keywords = normalizeSearchText(item.keywords.join(' '));
  const body = normalizeSearchText(item.body);
  return { title, subtitle, keywords, body, all: `${title} ${subtitle} ${keywords} ${body}` };
}

/**
 * 多关键词 AND 检索：每个关键词都必须命中；标题命中权重最高，其次关键词、副标题、正文。
 */
export function searchItems(
  items: SearchItem[],
  query: string,
  category: SearchCategory | 'all' = 'all',
): SearchHit[] {
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) return [];
  const hits: SearchHit[] = [];

  for (const item of items) {
    if (category !== 'all' && item.category !== category) continue;
    const fields = itemFields(item);
    let score = 0;
    let matched = true;
    let matchedIn: SearchHit['matchedIn'] = 'body';
    for (const token of tokens) {
      if (!fields.all.includes(token)) {
        matched = false;
        break;
      }
      if (fields.title.includes(token)) {
        score += 12;
        matchedIn = 'title';
      } else if (fields.keywords.includes(token)) {
        score += 6;
        matchedIn = 'keywords';
      } else if (fields.subtitle.includes(token)) {
        score += 4;
        matchedIn = 'subtitle';
      } else {
        score += 1;
      }
    }
    if (!matched) continue;
    score += Math.min(6, tokens.reduce((sum, token) => sum + fields.title.split(token).length - 1, 0));
    hits.push({ item, score, matchedIn });
  }

  return hits.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, 'zh-CN'));
}

export interface HighlightPart {
  text: string;
  match: boolean;
}

/** 把文本按关键词切成可安全渲染的片段（不返回 HTML 字符串）。 */
export function highlightParts(text: string, query: string): HighlightPart[] {
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0 || !text) return [{ text, match: false }];
  const escaped = tokens
    .sort((a, b) => b.length - a.length)
    .map((token) => token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const pattern = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts: HighlightPart[] = [];
  let lastIndex = 0;
  const normalizedSource = text;
  for (const match of normalizedSource.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > lastIndex) parts.push({ text: text.slice(lastIndex, start), match: false });
    parts.push({ text: text.slice(start, start + match[0].length), match: true });
    lastIndex = start + match[0].length;
  }
  if (lastIndex < text.length) parts.push({ text: text.slice(lastIndex), match: false });
  return parts.length > 0 ? parts : [{ text, match: false }];
}

export function excerptAround(text: string, query: string, radius = 46): string {
  const tokens = tokenizeQuery(query);
  const normalized = normalizeSearchText(text);
  let index = -1;
  for (const token of tokens) {
    const found = normalized.indexOf(token);
    if (found !== -1 && (index === -1 || found < index)) index = found;
  }
  if (index === -1 || text.length <= radius * 2) return text;
  const start = Math.max(0, index - radius);
  const end = Math.min(text.length, index + radius);
  return `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`;
}
