import { useEffect, useMemo, useState } from 'react';
import { MODULES, getModule } from '../data/modules';
import type { ModuleId } from '../data/modules';
import { PRACTICE_COUNT_OPTIONS } from '../data/site';
import type { QuestionTier, QuestionType, QuestionView } from '../data/types';
import QuestionRunner from './practice/QuestionRunner';

type ModuleFilter = ModuleId | 'all';
type TierFilter = QuestionTier | 'all';
type TypeFilter = QuestionType | 'all';
type CountFilter = number;

interface Props {
  questions: QuestionView[];
  baseUrl: string;
}

const TIERS: Array<{ id: TierFilter; label: string }> = [
  { id: 'all', label: '全部难度' },
  { id: 'basic', label: '基础' },
  { id: 'medium', label: '中档' },
  { id: 'hard', label: '压轴' },
];

const TYPES: Array<{ id: TypeFilter; label: string }> = [
  { id: 'all', label: '全部题型' },
  { id: 'single', label: '单选' },
  { id: 'multi', label: '多选' },
  { id: 'fill', label: '填空' },
  { id: 'solve', label: '解答' },
];

const TIER_ORDER: Record<QuestionTier, number> = { basic: 0, medium: 1, hard: 2 };

function shuffle<T>(items: T[]): T[] {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [next[index], next[target]] = [next[target], next[index]];
  }
  return next;
}

function selectPool(
  questions: QuestionView[],
  moduleFilter: ModuleFilter,
  tierFilter: TierFilter,
  typeFilter: TypeFilter,
): QuestionView[] {
  return questions.filter((question) => {
    if (moduleFilter !== 'all' && question.moduleId !== moduleFilter) return false;
    if (tierFilter !== 'all' && question.tier !== tierFilter) return false;
    if (typeFilter !== 'all' && question.type !== typeFilter) return false;
    return true;
  });
}

/** 题量足够时按「模块轮转」抽题，避免一组题全挤在同一模块。 */
function selectSession(pool: QuestionView[], count: CountFilter): QuestionView[] {
  if (count <= 0 || pool.length <= count) return shuffle(pool);
  if (new Set(pool.map((question) => question.moduleId)).size > 3) {
    const byModule = new Map<string, QuestionView[]>();
    pool.forEach((question) => {
      const list = byModule.get(question.moduleId) ?? [];
      list.push(question);
      byModule.set(question.moduleId, list);
    });
    const groups = [...byModule.values()].map((group) => shuffle(group));
    const mixed: QuestionView[] = [];
    let round = 0;
    while (mixed.length < count && groups.some((group) => group[round])) {
      for (const group of groups) {
        if (group[round] && mixed.length < count) mixed.push(group[round]);
      }
      round += 1;
    }
    return mixed.length >= count ? mixed : shuffle(pool).slice(0, count);
  }
  // 单模块内按难度梯度抽取，再打乱顺序。
  const sorted = [...pool].sort((a, b) => TIER_ORDER[a.tier] - TIER_ORDER[b.tier]);
  const byTier = new Map<QuestionTier, QuestionView[]>();
  sorted.forEach((question) => {
    const list = byTier.get(question.tier) ?? [];
    list.push(question);
    byTier.set(question.tier, list);
  });
  const picked: QuestionView[] = [];
  const tiers: QuestionTier[] = ['basic', 'medium', 'hard'];
  const shuffledGroups = tiers.map((tier) => shuffle(byTier.get(tier) ?? []));
  let round = 0;
  while (picked.length < count && shuffledGroups.some((group) => group[round])) {
    for (const group of shuffledGroups) {
      if (group[round] && picked.length < count) picked.push(group[round]);
    }
    round += 1;
  }
  return shuffle(picked.length >= count ? picked : shuffle(pool).slice(0, count));
}

export default function PracticeApp({ questions, baseUrl }: Props) {
  const [moduleFilter, setModuleFilter] = useState<ModuleFilter>('all');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [count, setCount] = useState<CountFilter>(10);
  const [session, setSession] = useState<QuestionView[] | null>(null);
  const [sessionTitle, setSessionTitle] = useState('混合专项训练');
  const [sessionContext, setSessionContext] = useState('Mixed practice');

  const startQuestions = (list: QuestionView[], title: string, context: string) => {
    if (list.length === 0) return;
    setSessionTitle(title);
    setSessionContext(context);
    setSession(list);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qParam = params.get('q');
    if (qParam) {
      const found = questions.find((question) => question.id === qParam);
      if (found) {
        startQuestions(
          [found],
          `${getModule(found.moduleId).title} · 单题精练`,
          `Focused question · ${found.id}`,
        );
        return;
      }
    }

    let nextModule: ModuleFilter = 'all';
    let nextTier: TierFilter = 'all';
    let nextType: TypeFilter = 'all';
    let nextCount: CountFilter = 10;

    const moduleParam = params.get('module');
    if (moduleParam && MODULES.some((module) => module.id === moduleParam)) {
      nextModule = moduleParam as ModuleId;
      setModuleFilter(nextModule);
    }
    const tierParam = params.get('tier') ?? params.get('difficulty');
    if (tierParam && ['basic', 'medium', 'hard'].includes(tierParam)) {
      nextTier = tierParam as TierFilter;
      setTierFilter(nextTier);
    }
    const typeParam = params.get('type');
    if (typeParam && ['single', 'multi', 'fill', 'solve'].includes(typeParam)) {
      nextType = typeParam as TypeFilter;
      setTypeFilter(nextType);
    }
    const countParam = params.get('count');
    if (countParam === 'all') {
      nextCount = 0;
      setCount(0);
    } else if (countParam && ['6', '10', '15'].includes(countParam)) {
      nextCount = Number(countParam);
      setCount(nextCount);
    }

    const pool = selectPool(questions, nextModule, nextTier, nextType);
    const validCounts = [6, 10, 15];
    const effectiveCount = validCounts.includes(nextCount) ? nextCount : 0;
    if (pool.length > 0 && validCounts.includes(nextCount) && pool.length >= effectiveCount) {
      const module = nextModule === 'all' ? null : getModule(nextModule);
      startQuestions(
        selectSession(pool, effectiveCount),
        module ? `${module.title}专项训练` : '混合专项训练',
        module ? 'Focused practice' : 'Mixed practice',
      );
    }
    // Only react to the initial URL; filter changes are user-driven afterwards.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pool = useMemo(
    () => selectPool(questions, moduleFilter, tierFilter, typeFilter),
    [questions, moduleFilter, tierFilter, typeFilter],
  );

  const selectedModule = moduleFilter === 'all' ? null : getModule(moduleFilter);
  const sessionPreview = Math.min(pool.length, count === 0 ? pool.length : count);

  const start = () => {
    const next = selectSession(pool, count);
    startQuestions(
      next,
      selectedModule ? `${selectedModule.title}专项训练` : '混合专项训练',
      selectedModule ? 'Focused practice' : 'Mixed practice',
    );
  };

  if (session) {
    return (
      <QuestionRunner
        questions={session}
        baseUrl={baseUrl}
        title={sessionTitle}
        contextLabel={sessionContext}
        onExit={() => {
          setSession(null);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        showBackLink
        exitLabel="退出本组"
      />
    );
  }

  return (
    <div className="practice-builder">
      <section className="practice-config paper-card">
        <div className="practice-config__head">
          <div>
            <span className="eyebrow">Build a set</span>
            <h2>搭一组适合现在的题</h2>
            <p>先选模块和难度，再决定题量。每组都支持即时判分、多选部分给分、解答题评分点自评和错题归档。</p>
          </div>
          <div className="practice-count-badge">
            <strong>{sessionPreview}</strong>
            <span>题将被选中</span>
          </div>
        </div>

        <div className="practice-filter-block">
          <span className="field-label">训练模块</span>
          <div className="module-filter-grid">
            <button
              type="button"
              className={`module-filter module-filter--all${moduleFilter === 'all' ? ' is-active' : ''}`}
              onClick={() => setModuleFilter('all')}
              aria-pressed={moduleFilter === 'all'}
            >
              <span className="module-filter__glyph">∞</span>
              <span>
                <strong>混合训练</strong>
                <small>跨模块切换思维</small>
              </span>
              <em>{questions.length}</em>
            </button>
            {MODULES.map((module) => {
              const moduleCount = questions.filter((question) => question.moduleId === module.id).length;
              return (
                <button
                  type="button"
                  key={module.id}
                  className={`module-filter${moduleFilter === module.id ? ' is-active' : ''}`}
                  onClick={() => setModuleFilter(module.id)}
                  aria-pressed={moduleFilter === module.id}
                >
                  <span className="module-filter__glyph">{module.glyph}</span>
                  <span>
                    <strong>{module.title}</strong>
                    <small>{module.tagline}</small>
                  </span>
                  <em>{moduleCount}</em>
                </button>
              );
            })}
          </div>
        </div>

        <div className="practice-filter-row">
          <div className="practice-filter-block">
            <span className="field-label">难度</span>
            <div className="segmented" role="group" aria-label="选择难度">
              {TIERS.map((tier) => (
                <button
                  type="button"
                  key={tier.id}
                  className={tierFilter === tier.id ? 'is-active' : ''}
                  onClick={() => setTierFilter(tier.id)}
                  aria-pressed={tierFilter === tier.id}
                >
                  {tier.label}
                </button>
              ))}
            </div>
          </div>
          <div className="practice-filter-block">
            <span className="field-label">题型</span>
            <div className="segmented" role="group" aria-label="选择题型">
              {TYPES.map((type) => (
                <button
                  type="button"
                  key={type.id}
                  className={typeFilter === type.id ? 'is-active' : ''}
                  onClick={() => setTypeFilter(type.id)}
                  aria-pressed={typeFilter === type.id}
                >
                  {type.label}
                </button>
              ))}
            </div>
          </div>
          <div className="practice-filter-block">
            <span className="field-label">题量</span>
            <div className="segmented segmented--wrap" role="group" aria-label="选择题量">
              {PRACTICE_COUNT_OPTIONS.map((option) => (
                <button
                  type="button"
                  key={option.value}
                  className={count === option.value ? 'is-active' : ''}
                  onClick={() => setCount(option.value)}
                  aria-pressed={count === option.value}
                >
                  {option.value === 0 ? '全部' : `${option.value} 题`}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="practice-start-row">
          <div className="practice-start-copy">
            <strong>
              {selectedModule ? selectedModule.title : '混合训练'} · {pool.length} 道题可匹配
            </strong>
            <p>
              {pool.length === 0
                ? '当前组合没有题目，换一个难度或题型。'
                : `本次将抽取 ${sessionPreview} 道题，预计用时约 ${Math.max(
                    5,
                    Math.round(
                      pool
                        .slice(0, Math.max(1, sessionPreview))
                        .reduce((sum, question) => sum + question.estimatedSeconds, 0) / 60,
                    ),
                  )} 分钟。`}
            </p>
          </div>
          <button type="button" className="btn btn--ink btn--lg" onClick={start} disabled={pool.length === 0}>
            开始本组训练
            <span className="btn-arrow" aria-hidden="true">↗</span>
          </button>
        </div>
      </section>

      <aside className="practice-recommend">
        <div className="practice-recommend__head">
          <span className="eyebrow eyebrow--gold">How to train</span>
          <h3>别只刷“看起来会”的题</h3>
        </div>
        <ol className="ordered-steps">
          <li>
            <span>01</span>
            <div>
              <strong>先独立完成</strong>
              <p>不翻公式、不看提示。卡住超过 3 分钟就先标记跳过。</p>
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <strong>对评分点，而不是只对答案</strong>
              <p>解答题写完才对照评分点：对象、过程、原始方程、结果、讨论，缺哪条扣哪条。</p>
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <strong>给错误归类</strong>
              <p>审题、模型、规律、运算、表达、策略，六选一，才能对症复习。</p>
            </div>
          </li>
        </ol>
      </aside>
    </div>
  );
}
