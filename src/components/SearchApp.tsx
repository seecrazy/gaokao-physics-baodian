import { useEffect, useMemo, useRef, useState } from 'react';
import {
  SEARCH_CATEGORY_LABELS,
  SEARCH_CATEGORY_ORDER,
  excerptAround,
  highlightParts,
  isSearchIndex,
  searchItems,
  tokenizeQuery,
  type SearchCategory,
  type SearchIndex,
  type SearchItem,
} from '../lib/search';

interface Props {
  indexUrl: string;
  baseUrl: string;
}

const QUICK_TERMS = ['动能定理', '带电粒子', '楞次定律', '向心力', '光电效应', '逐差法', '错题复习', '满分路线'];

function joinUrl(baseUrl: string, path: string): string {
  return `${baseUrl}${path.replace(/^\/+/, '')}`;
}

function Highlighted({ text, query }: { text: string; query: string }) {
  const parts = highlightParts(text, query);
  return (
    <>
      {parts.map((part, index) =>
        part.match ? (
          <mark key={index} className="search-mark">
            {part.text}
          </mark>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </>
  );
}

function categoryCounts(items: SearchItem[]): Record<SearchCategory, number> {
  const counts: Record<SearchCategory, number> = { lesson: 0, formula: 0, question: 0, page: 0 };
  for (const item of items) counts[item.category] += 1;
  return counts;
}

export default function SearchApp({ indexUrl, baseUrl }: Props) {
  const [index, setIndex] = useState<SearchIndex | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<SearchCategory | 'all'>('all');
  const [limit, setLimit] = useState(24);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initial = params.get('q');
    if (initial) setQuery(initial);
    const cat = params.get('category');
    if (cat && SEARCH_CATEGORY_ORDER.includes(cat as SearchCategory)) {
      setCategory(cat as SearchCategory);
    }
    let cancelled = false;
    fetch(indexUrl)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((data: unknown) => {
        if (cancelled) return;
        if (!isSearchIndex(data)) {
          setError('索引文件格式不正确');
          return;
        }
        setIndex(data);
      })
      .catch(() => {
        if (!cancelled) setError('搜索索引加载失败');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [indexUrl]);

  useEffect(() => {
    setLimit(24);
  }, [query, category]);

  const tokens = useMemo(() => tokenizeQuery(query), [query]);
  const counts = useMemo(() => (index ? categoryCounts(index.items) : null), [index]);
  const hits = useMemo(() => {
    if (!index || tokens.length === 0) return [];
    return searchItems(index.items, query, category);
  }, [category, index, query, tokens.length]);

  const visible = hits.slice(0, limit);

  const updateQuery = (value: string) => {
    setQuery(value);
    const params = new URLSearchParams(window.location.search);
    if (value.trim()) params.set('q', value.trim());
    else params.delete('q');
    if (category !== 'all') params.set('category', category);
    else params.delete('category');
    const search = params.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${search ? `?${search}` : ''}`);
  };

  const updateCategory = (next: SearchCategory | 'all') => {
    setCategory(next);
    const params = new URLSearchParams(window.location.search);
    if (next === 'all') params.delete('category');
    else params.set('category', next);
    const search = params.toString();
    window.history.replaceState(null, '', `${window.location.pathname}${search ? `?${search}` : ''}`);
  };

  return (
    <div className="search-app">
      <form
        className="search-shell paper-card"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          inputRef.current?.focus();
        }}
      >
        <label className="search-input-row">
          <span className="sr-only">搜索全站内容</span>
          <svg viewBox="0 0 24 24" aria-hidden="true" className="search-input-icon">
            <circle cx="11" cy="11" r="6.5"></circle>
            <path d="m16 16 4.5 4.5"></path>
          </svg>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => updateQuery(event.target.value)}
            placeholder="搜索知识点、公式、题目或训练方法，例如：动能定理 条件"
            autoComplete="off"
            spellCheck={false}
            aria-label="搜索关键词"
          />
          {query && (
            <button type="button" className="search-clear" onClick={() => updateQuery('')} aria-label="清除搜索关键词">
              ×
            </button>
          )}
        </label>

        <div className="search-filter-row">
          <div className="formula-category-bar" role="group" aria-label="按内容分类筛选">
            <button
              type="button"
              className={category === 'all' ? 'is-active' : ''}
              onClick={() => updateCategory('all')}
              aria-pressed={category === 'all'}
            >
              全部 <span>{index ? index.items.length : '—'}</span>
            </button>
            {SEARCH_CATEGORY_ORDER.map((item) => (
              <button
                type="button"
                key={item}
                className={category === item ? 'is-active' : ''}
                onClick={() => updateCategory(item)}
                aria-pressed={category === item}
              >
                {SEARCH_CATEGORY_LABELS[item]} <span>{counts ? counts[item] : '—'}</span>
              </button>
            ))}
          </div>
        </div>

        {loading && (
          <div className="search-loading" role="status">
            <span className="search-loading__spinner" aria-hidden="true"></span>
            正在加载静态搜索索引…
          </div>
        )}
        {error && !loading && (
          <div className="search-error" role="alert">
            <strong>{error}</strong>
            <p>请刷新页面重试；开发环境下搜索索引只在构建/预览时生成，也可以直接浏览知识地图或公式速查。</p>
          </div>
        )}

        {!loading && index && (
          <div className="search-status" role="status" aria-live="polite">
            {tokens.length === 0 ? (
              <span>
                输入关键词开始搜索。多个关键词用空格分开，结果需同时包含全部关键词（AND 匹配）。
              </span>
            ) : (
              <span>
                找到 <strong>{hits.length}</strong> 条与{' '}
                <em>“{tokens.join(' ')}”</em> 相关的结果
                {category !== 'all' ? `（${SEARCH_CATEGORY_LABELS[category]}）` : ''}
                {hits.length > visible.length ? `，当前显示前 ${visible.length} 条` : ''}。
              </span>
            )}
          </div>
        )}
      </form>

      {!loading && index && tokens.length === 0 && (
        <div className="search-empty-hints">
          <span className="eyebrow">Try these</span>
          <h2>试试这些关键词</h2>
          <div className="search-quick-terms">
            {QUICK_TERMS.map((term) => (
              <button type="button" key={term} onClick={() => updateQuery(term)}>
                {term}
              </button>
            ))}
          </div>
          <p>
            索引覆盖：{index.items.length} 条内容，包括 16 节微课正文、59 条公式、1500 道原创题，以及满分路线、满分五关、四步答题法与常见问题。
            标题命中的结果会排在前面。
          </p>
        </div>
      )}

      {!loading && index && tokens.length > 0 && hits.length === 0 && (
        <div className="empty-state search-empty">
          <strong>没有找到包含“{tokens.join(' ')}”的内容</strong>
          <p>检查关键词是否写错，减少一个关键词，或切换分类筛选后再试。</p>
          <div className="btn-row">
            <button
              type="button"
              className="btn btn--ink"
              onClick={() => {
                updateQuery('');
                updateCategory('all');
              }}
            >
              清空关键词和筛选
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => updateCategory('all')}>
              查看全部分类
            </button>
          </div>
        </div>
      )}

      {visible.length > 0 && (
        <ol className="search-results">
          {visible.map((hit) => {
            const excerpt = excerptAround(hit.item.body, query, 54);
            return (
              <li key={hit.item.id}>
                <a className="search-result paper-card" href={joinUrl(baseUrl, hit.item.url)}>
                  <span className="search-result__meta">
                    <span className={`search-result__cat search-result__cat--${hit.item.category}`}>
                      {SEARCH_CATEGORY_LABELS[hit.item.category]}
                    </span>
                    <span className="search-result__where">
                      {hit.matchedIn === 'title' ? '标题命中' : hit.matchedIn === 'keywords' ? '关键词命中' : hit.matchedIn === 'subtitle' ? '副标题命中' : '正文命中'}
                    </span>
                  </span>
                  <strong className="search-result__title">
                    <Highlighted text={hit.item.title} query={query} />
                  </strong>
                  <span className="search-result__subtitle">
                    <Highlighted text={hit.item.subtitle} query={query} />
                  </span>
                  <span className="search-result__excerpt">
                    <Highlighted text={excerpt} query={query} />
                  </span>
                  <span className="search-result__arrow" aria-hidden="true">
                    ↗
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      )}

      {hits.length > visible.length && (
        <div className="search-more">
          <button type="button" className="btn btn--ghost" onClick={() => setLimit((value) => value + 24)}>
            显示更多结果（还有 {hits.length - visible.length} 条）
          </button>
        </div>
      )}
    </div>
  );
}
