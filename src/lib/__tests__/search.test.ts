import { describe, expect, it } from 'vitest';
import {
  excerptAround,
  highlightParts,
  isSearchIndex,
  normalizeSearchText,
  SEARCH_CATEGORY_LABELS,
  SEARCH_CATEGORY_ORDER,
  searchItems,
  tokenizeQuery,
} from '../search';
import type { SearchItem } from '../search';
import {
  buildSearchIndex,
  stripMarkdownToText,
  stripMathToText,
} from '../search-index';

const ITEMS: SearchItem[] = [
  {
    id: 'a',
    category: 'lesson',
    title: '动量守恒定律',
    subtitle: '碰撞模型与反冲',
    body: '系统不受外力时总动量保持不变，适用于碰撞与爆炸。',
    keywords: ['动量', '碰撞', '反冲'],
    url: '/lesson/momentum-collisions',
  },
  {
    id: 'b',
    category: 'formula',
    title: '动能定理',
    subtitle: '力与位移的关系',
    body: '合外力做功等于动能变化；涉及动量时也可结合使用。',
    keywords: ['功', '动能', '动能定理'],
    url: '/formulas?module=energy-momentum&focus=f3-01',
  },
  {
    id: 'c',
    category: 'question',
    title: '板块模型综合题',
    subtitle: '动量守恒与能量守恒',
    body: '地面光滑，滑块滑上长木板后最终达到共同速度。',
    keywords: ['板块', '滑块', '动量'],
    url: '/practice?q=m3-04',
  },
];

describe('搜索文本处理', () => {
  it('normalizeSearchText 做 NFKC 与大小写归一', () => {
    expect(normalizeSearchText('Ｆ＝ＢＩＬ 能量')).toBe('f=bil 能量');
    expect(normalizeSearchText(null as unknown as string)).toBe('');
  });

  it('tokenizeQuery 按空白切分、去重并保序', () => {
    expect(tokenizeQuery('  动量  动量  碰撞 ')).toEqual(['动量', '碰撞']);
    expect(tokenizeQuery('Lorentz Force')).toEqual(['lorentz', 'force']);
    expect(tokenizeQuery('   ')).toEqual([]);
    expect(tokenizeQuery('')).toEqual([]);
  });

  it('分类标签与顺序完整', () => {
    expect(SEARCH_CATEGORY_ORDER).toEqual(['lesson', 'formula', 'question', 'page']);
    expect(SEARCH_CATEGORY_LABELS.lesson).toBe('微课');
    expect(SEARCH_CATEGORY_LABELS.formula).toBe('公式');
    expect(SEARCH_CATEGORY_LABELS.question).toBe('题目');
    expect(SEARCH_CATEGORY_LABELS.page).toBe('页面');
  });
});

describe('searchItems 检索与排序', () => {
  it('空查询返回空数组', () => {
    expect(searchItems(ITEMS, '')).toEqual([]);
    expect(searchItems(ITEMS, '   ')).toEqual([]);
  });

  it('标题命中优先于副标题、关键词与正文', () => {
    const hits = searchItems(ITEMS, '动量');
    expect(hits.map((hit) => hit.item.id)).toEqual(['a', 'c', 'b']);
    expect(hits[0].matchedIn).toBe('title');
    expect(hits[0].score).toBeGreaterThan(hits[1].score);
    expect(hits[1].score).toBeGreaterThan(hits[2].score);
  });

  it('多关键词为 AND 关系', () => {
    expect(searchItems(ITEMS, '动量 碰撞').map((hit) => hit.item.id)).toEqual(['a']);
    expect(searchItems(ITEMS, '动量 光滑').map((hit) => hit.item.id)).toEqual(['c']);
    expect(searchItems(ITEMS, '动量 不存在词')).toEqual([]);
  });

  it('支持按分类过滤', () => {
    expect(searchItems(ITEMS, '动量', 'formula').map((hit) => hit.item.id)).toEqual(['b']);
    expect(searchItems(ITEMS, '动量', 'lesson').map((hit) => hit.item.id)).toEqual(['a']);
    expect(searchItems(ITEMS, '动量', 'page')).toEqual([]);
  });

  it('大小写与全角输入可匹配', () => {
    const english: SearchItem[] = [
      {
        id: 'e',
        category: 'formula',
        title: 'Lorentz Force',
        subtitle: '磁场',
        body: 'F = qvB',
        keywords: ['lorentz'],
        url: '/formulas',
      },
    ];
    expect(searchItems(english, 'ＬＯＲＥＮＴＺ').map((hit) => hit.item.id)).toEqual(['e']);
    expect(searchItems(english, 'qvB').map((hit) => hit.item.id)).toEqual(['e']);
  });
});

describe('高亮与摘要', () => {
  it('highlightParts 切出匹配片段', () => {
    expect(highlightParts('动量守恒与动量定理', '动量')).toEqual([
      { text: '动量', match: true },
      { text: '守恒与', match: false },
      { text: '动量', match: true },
      { text: '定理', match: false },
    ]);
    expect(highlightParts('没有命中', '电场')).toEqual([{ text: '没有命中', match: false }]);
    expect(highlightParts('任意文本', '')).toEqual([{ text: '任意文本', match: false }]);
    expect(highlightParts('', '动量')).toEqual([{ text: '', match: false }]);
  });

  it('highlightParts 把特殊字符当作字面量', () => {
    const parts = highlightParts('公式 v=v0+at 与 a.t', 'a.t');
    expect(parts.some((part) => part.match && part.text === 'a.t')).toBe(true);
    expect(parts.every((part) => typeof part.text === 'string')).toBe(true);
  });

  it('excerptAround 在长文本中截取关键词附近', () => {
    const long = `${'甲'.repeat(60)}动量守恒${'乙'.repeat(60)}`;
    const excerpt = excerptAround(long, '动量', 10);
    expect(excerpt.startsWith('…')).toBe(true);
    expect(excerpt.endsWith('…')).toBe(true);
    expect(excerpt).toContain('动量守恒');
    expect(excerpt.length).toBeLessThan(long.length);

    expect(excerptAround('短文本动量', '动量', 20)).toBe('短文本动量');
    expect(excerptAround('没有任何关键词', '电场', 5)).toBe('没有任何关键词');
  });
});

describe('isSearchIndex 校验', () => {
  it('接受合法索引并拒绝非法结构', () => {
    expect(isSearchIndex({ version: 1, items: ITEMS })).toBe(true);
    expect(isSearchIndex({ version: 1, items: [] })).toBe(true);
    expect(isSearchIndex(null)).toBe(false);
    expect(isSearchIndex({ version: 2, items: [] })).toBe(false);
    expect(isSearchIndex({ version: 1, items: 'nope' })).toBe(false);
    expect(isSearchIndex({ version: 1, items: [{ id: 1, title: 'x' }] })).toBe(false);
  });
});

describe('索引构建辅助', () => {
  it('stripMathToText 去掉 LaTeX 命令并保留可读片段', () => {
    const text = stripMathToText('由 $v=\\frac{x}{t}$ 得 $a=\\sqrt{2}\\,\\mathrm{m/s^2}$，选 B');
    expect(text).not.toContain('$');
    expect(text).not.toContain('\\');
    expect(text).toContain('x/t');
    expect(text).toContain('√2');
    expect(text).toContain('m/s');
    expect(text).toContain('选 B');
  });

  it('stripMarkdownToText 去掉 frontmatter、标题符号、链接与组件标签', () => {
    const markdown = [
      '---',
      'title: "测试"',
      '---',
      '# 核心重构',
      '- 要点一：动量 $p=mv$',
      '[链接文字](https://example.com) 与 <Badge text="x" />',
      '```js',
      'const hidden = 1;',
      '```',
    ].join('\n');
    const text = stripMarkdownToText(markdown);
    expect(text).toContain('核心重构');
    expect(text).toContain('要点一');
    expect(text).toContain('链接文字');
    expect(text).not.toContain('title');
    expect(text).not.toContain('example.com');
    expect(text).not.toContain('const hidden');
    expect(text).not.toContain('Badge');
  });

  it('buildSearchIndex 生成包含四类条目的合法索引', () => {
    const index = buildSearchIndex([
      {
        slug: 'test-lesson',
        title: '测试微课',
        summary: '一句话摘要',
        objectives: ['目标一', '目标二'],
        checks: ['自检一', '自检二'],
        body: '## 核心重构\n\n动量守恒定律 $m_1v_1=m_2v_2$。',
      },
    ]);
    expect(isSearchIndex(index)).toBe(true);
    const categories = new Set(index.items.map((item) => item.category));
    expect(categories).toEqual(new Set(['lesson', 'formula', 'question', 'page']));
    const ids = index.items.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(index.items.every((item) => item.url.startsWith('/'))).toBe(true);
    expect(index.items.every((item) => item.title.length > 0 && item.body.length > 0)).toBe(true);

    const lesson = index.items.find((item) => item.id === 'lesson-test-lesson');
    expect(lesson).toMatchObject({ category: 'lesson', url: '/lesson/test-lesson', title: '测试微课' });
    expect(lesson?.body).toContain('目标一');
    expect(lesson?.body).not.toContain('\\frac');

    expect(index.items.find((item) => item.id === 'formula-f1-01')).toMatchObject({
      category: 'formula',
      url: '/formulas?module=mechanics&focus=f1-01',
    });
    expect(index.items.find((item) => item.id === 'question-m1-01')).toMatchObject({
      category: 'question',
      url: '/practice?q=m1-01',
    });
    expect(index.items.filter((item) => item.category === 'formula')).toHaveLength(59);
    expect(index.items.filter((item) => item.category === 'question')).toHaveLength(1500);
    expect(index.items.filter((item) => item.category === 'lesson')).toHaveLength(1);

    const hits = searchItems(index.items, '动量守恒', 'lesson');
    expect(hits.some((hit) => hit.item.id === 'lesson-test-lesson')).toBe(true);
    expect(searchItems(index.items, 'f1-01', 'formula').map((hit) => hit.item.id)).toEqual(['formula-f1-01']);
  });
});
