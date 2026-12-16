import { useEffect, useMemo, useState } from 'react';
import type { FormulaView } from '../data/types';
import { MathHtml } from './question/QuestionParts';

interface ModuleChip {
  id: string;
  title: string;
  glyph: string;
}

interface Props {
  formulas: FormulaView[];
  modules: ModuleChip[];
}

function normalize(value: string): string {
  return value.toLowerCase().replace(/\s+/g, '');
}

export default function FormulaExplorer({ formulas, modules }: Props) {
  const [query, setQuery] = useState('');
  const [moduleId, setModuleId] = useState('all');
  const [focusId, setFocusId] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const moduleParam = params.get('module');
    const focusParam = params.get('focus');
    const focusedFormula = focusParam ? formulas.find((item) => item.id === focusParam) : undefined;
    if (focusedFormula) {
      // 聚焦公式时定位到它所属的模块，并滚动到卡片。
      setFocusId(focusedFormula.id);
      setModuleId(focusedFormula.moduleId);
      window.setTimeout(() => {
        const target = document.getElementById(`formula-${focusedFormula.id}`);
        target?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        target?.focus({ preventScroll: true });
      }, 120);
    } else if (moduleParam && modules.some((item) => item.id === moduleParam)) {
      setModuleId(moduleParam);
    }
  }, [formulas, modules]);

  const normalizedQuery = normalize(query);

  const filtered = useMemo(() => {
    return formulas.filter((formula) => {
      if (moduleId !== 'all' && formula.moduleId !== moduleId) return false;
      if (!normalizedQuery) return true;
      const moduleTitle = modules.find((item) => item.id === formula.moduleId)?.title ?? '';
      const haystack = normalize(
        [formula.title, formula.plain, formula.condition, formula.caution, formula.id, moduleTitle].join(' '),
      );
      return haystack.includes(normalizedQuery);
    });
  }, [formulas, moduleId, modules, normalizedQuery]);

  const grouped = useMemo(() => {
    return modules
      .map((module) => ({
        ...module,
        items: filtered.filter((formula) => formula.moduleId === module.id),
      }))
      .filter((group) => group.items.length > 0);
  }, [filtered, modules]);

  const resetFilters = () => {
    setQuery('');
    setModuleId('all');
    setFocusId('');
  };

  return (
    <div className="formula-explorer">
      <div className="formula-toolbar paper-card">
        <label className="formula-search">
          <span className="sr-only">搜索公式</span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5"></circle>
            <path d="m16 16 4.5 4.5"></path>
          </svg>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索公式、物理量或适用条件，例如：动能定理、安培力、有效值"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="清除搜索">
              ×
            </button>
          )}
        </label>
      </div>

      <div className="formula-category-bar" role="group" aria-label="公式模块筛选">
        <button
          type="button"
          className={moduleId === 'all' ? 'is-active' : ''}
          onClick={() => setModuleId('all')}
          aria-pressed={moduleId === 'all'}
        >
          全部 <span>{formulas.length}</span>
        </button>
        {modules.map((module) => (
          <button
            type="button"
            key={module.id}
            className={moduleId === module.id ? 'is-active' : ''}
            onClick={() => setModuleId(module.id)}
            aria-pressed={moduleId === module.id}
          >
            <i aria-hidden="true">{module.glyph}</i>
            {module.title}
            <span>{formulas.filter((formula) => formula.moduleId === module.id).length}</span>
          </button>
        ))}
      </div>

      <div className="formula-result-copy" role="status">
        <span>
          共找到 <strong>{filtered.length}</strong> 条公式
        </span>
        <span>先确认适用条件，再代入计算。</span>
      </div>

      {grouped.length === 0 ? (
        <div className="empty-state">
          <strong>没有匹配的公式</strong>
          <p>换一个关键词，或者切换到“全部”模块再试。</p>
          <button type="button" className="btn btn--ink" onClick={resetFilters}>
            清除全部筛选
          </button>
        </div>
      ) : (
        <div className="formula-groups">
          {grouped.map((group) => (
            <section className="formula-group" key={group.id} id={`module-${group.id}`}>
              <header className="formula-group__head">
                <span className="formula-group__glyph" aria-hidden="true">
                  {group.glyph}
                </span>
                <div>
                  <span>Formula set</span>
                  <h2>{group.title}</h2>
                </div>
                <em>{group.items.length} 条</em>
              </header>
              <div className="formula-card-grid">
                {group.items.map((formula) => (
                  <article
                    className={`formula-card paper-card${focusId === formula.id ? ' is-focused' : ''}`}
                    key={formula.id}
                    id={`formula-${formula.id}`}
                    tabIndex={-1}
                  >
                    <div className="formula-card__head">
                      <h3>{formula.title}</h3>
                      <span className="tag">{formula.id}</span>
                    </div>
                    <MathHtml html={formula.formulaHtml} className="formula-card__formula" />
                    <p className="formula-card__plain">{formula.plain}</p>
                    <div className="formula-card__condition">
                      <span>适用条件</span>
                      <p>{formula.condition}</p>
                    </div>
                    {formula.caution && (
                      <div className="formula-card__caution">
                        <span>易错提醒</span>
                        <p>{formula.caution}</p>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
