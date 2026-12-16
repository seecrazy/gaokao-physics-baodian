import { useEffect, useMemo, useState } from 'react';
import { DIAGNOSTIC_META } from '../data/diagnostic';
import { getModule, MODULES } from '../data/modules';
import type { ModuleId } from '../data/modules';
import type { QuestionView } from '../data/types';
import {
  diagnosticLevel,
  diagnosticTierLabel,
  scoreDiagnostic,
  weakestModules,
} from '../lib/diagnostic';
import { addMistake, saveDiagnostic } from '../lib/storage';
import type { DiagnosticResult, LearningGoal, QuestionResponse } from '../lib/types';
import { useProgress, useSettings } from './hooks';
import { ChoiceOptions, FillAnswer, MathHtml, SolutionBlock } from './question/QuestionParts';

interface Props {
  questions: QuestionView[];
  baseUrl: string;
}

type Stage = 'intro' | 'quiz' | 'result';

const GOALS: Array<{ id: LearningGoal; title: string; note: string }> = [
  { id: 'foundation', title: '基础补齐', note: '目标 75 分：先把会做的分拿稳' },
  { id: 'steady', title: '稳中求进', note: '目标 88 分：中档题做全、做快' },
  { id: 'full', title: '冲刺满分', note: '目标 100 分：主攻压轴与规范表达' },
];

const TYPE_LABELS: Record<string, string> = {
  single: '单选题',
  multi: '多选题',
  fill: '填空题',
  solve: '解答题',
};

function joinUrl(baseUrl: string, path: string): string {
  return `${baseUrl}${path.replace(/^\/+/, '')}`;
}

function answered(question: QuestionView, response: QuestionResponse | undefined): boolean {
  if (!response) return false;
  if (question.type === 'single' || question.type === 'multi') {
    return Boolean(response.selected && response.selected.length > 0);
  }
  return Boolean(response.text?.trim());
}

export default function DiagnosticApp({ questions, baseUrl }: Props) {
  const { settings, updateSettings, mounted: settingsMounted } = useSettings();
  const { progress, mounted: progressMounted } = useProgress();
  const [stage, setStage] = useState<Stage>('intro');
  const [index, setIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, QuestionResponse>>({});
  const [result, setResult] = useState<DiagnosticResult | null>(null);
  const [confirming, setConfirming] = useState(false);

  const mounted = settingsMounted && progressMounted;
  const savedDiagnostic = progress?.diagnostic ?? null;
  const current = questions[index];
  const answeredCount = useMemo(
    () => questions.filter((question) => answered(question, responses[question.id])).length,
    [questions, responses],
  );
  const unanswered = questions.length - answeredCount;
  const progressPercent = questions.length ? Math.round((answeredCount / questions.length) * 100) : 0;

  useEffect(() => {
    document.documentElement.dataset.stage = stage;
    return () => {
      delete document.documentElement.dataset.stage;
    };
  }, [stage]);

  const setResponse = (questionId: string, response: QuestionResponse) => {
    setResponses((previous) => ({ ...previous, [questionId]: response }));
    setConfirming(false);
  };

  const scrollTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const startQuiz = () => {
    setStage('quiz');
    setIndex(0);
    setResponses({});
    setResult(null);
    setConfirming(false);
    scrollTop();
  };

  const viewSavedResult = () => {
    if (!savedDiagnostic) return;
    setResult(savedDiagnostic);
    setStage('result');
    scrollTop();
  };

  const submitDiagnostic = () => {
    const nextResult = scoreDiagnostic(questions, responses);
    saveDiagnostic(nextResult);
    // 错题自动进入错题本，默认错因为「待归因」。
    for (const id of nextResult.wrongIds) {
      const question = questions.find((item) => item.id === id);
      if (question) addMistake(id, question.moduleId);
    }
    setResult(nextResult);
    setStage('result');
    setConfirming(false);
    scrollTop();
  };

  const handleSubmitClick = () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    submitDiagnostic();
  };

  if (stage === 'intro') {
    return (
      <div className="diagnostic-app">
        <section className="diagnostic-intro-grid">
          <article className="diagnostic-intro panel">
            <span className="eyebrow">Diagnose · 先定位，再努力</span>
            <h2>16 道题，找到最该先补的三个漏洞</h2>
            <p>
              覆盖八大模块和基础、中档两个层级，每个模块 2 道客观题。诊断只用于定位漏洞，
              不制造虚假的分数预测；交卷后自动生成等级、模块表现与一份 14 天修复计划。
            </p>
            <div className="diagnostic-specs">
              <div>
                <strong>{DIAGNOSTIC_META.questionCount}</strong>
                <span>道诊断题</span>
              </div>
              <div>
                <strong>{DIAGNOSTIC_META.durationMinutes}</strong>
                <span>分钟建议用时</span>
              </div>
              <div>
                <strong>{MODULES.length}</strong>
                <span>大知识模块</span>
              </div>
            </div>
            <div className="diagnostic-rules">
              <div>
                <span className="rule-index">01</span>
                <p>不查资料、不使用计算器，按真实考试状态独立作答。</p>
              </div>
              <div>
                <span className="rule-index">02</span>
                <p>作答过程中不显示答案；遇到卡题先跳过，交卷后再回看解析。</p>
              </div>
              <div>
                <span className="rule-index">03</span>
                <p>错题自动进入错题本，数据只保存在本机浏览器，不会上传。</p>
              </div>
            </div>
          </article>

          <aside className="diagnostic-settings panel">
            <span className="eyebrow eyebrow--gold">开始前设置</span>
            <h3>先定下这阶段的目标</h3>
            <div className="setup-field">
              <span className="field-label">当前目标</span>
              <div className="setup-goal-list">
                {GOALS.map((goal) => (
                  <button
                    type="button"
                    key={goal.id}
                    className={`setup-goal${settings.goal === goal.id ? ' is-active' : ''}`}
                    onClick={() => updateSettings({ goal: goal.id })}
                    aria-pressed={settings.goal === goal.id}
                  >
                    <span>
                      <strong>{goal.title}</strong>
                      <small>{goal.note}</small>
                    </span>
                    <span className="setup-goal__check">{settings.goal === goal.id ? '✓' : ''}</span>
                  </button>
                ))}
              </div>
            </div>
            <button className="btn btn--ink btn--lg diagnostic-start" type="button" onClick={startQuiz}>
              开始诊断
              <span className="btn-arrow" aria-hidden="true">↗</span>
            </button>
            <p className="form-note">建议在安静环境下连续完成；中途可以自由返回修改答案。</p>

            {mounted && savedDiagnostic && (
              <div className="saved-diagnostic">
                <div>
                  <span>上次诊断</span>
                  <strong>
                    {savedDiagnostic.correct}/{savedDiagnostic.total} · {savedDiagnostic.percent}%
                  </strong>
                </div>
                <button type="button" className="text-link" onClick={viewSavedResult}>
                  查看报告 ↗
                </button>
              </div>
            )}
          </aside>
        </section>
      </div>
    );
  }

  if (stage === 'quiz') {
    return (
      <div className="diagnostic-app diagnostic-quiz">
        <header className="quiz-topbar">
          <div>
            <span className="quiz-kicker">满分诊断</span>
            <strong>
              第 {index + 1} 题 <span>/ {questions.length}</span>
            </strong>
          </div>
          <div className="quiz-progress">
            <div className="quiz-progress__track">
              <span style={{ width: `${progressPercent}%` }}></span>
            </div>
            <span>{answeredCount} 已作答</span>
          </div>
        </header>

        {current && (
          <article className="question-card question-card--diagnostic">
            <div className="question-meta-row">
              <span className={`tag tag--tier tag--${current.tier}`}>
                {diagnosticTierLabel(current.tier)}
              </span>
              <span className="tag">{getModule(current.moduleId).title}</span>
              <span className="question-type-label">{TYPE_LABELS[current.type]}</span>
            </div>
            <div className="question-number-row">
              <span className="question-number">Q{String(index + 1).padStart(2, '0')}</span>
              <MathHtml html={current.stemHtml} className="question-stem" />
            </div>

            {(current.type === 'single' || current.type === 'multi') && (
              <ChoiceOptions
                view={current}
                selected={responses[current.id]?.selected ?? []}
                onSelect={(choiceIndex) => {
                  if (current.type === 'single') {
                    setResponse(current.id, { selected: [choiceIndex] });
                    return;
                  }
                  const existing = responses[current.id]?.selected ?? [];
                  const next = existing.includes(choiceIndex)
                    ? existing.filter((item) => item !== choiceIndex)
                    : [...existing, choiceIndex].sort((a, b) => a - b);
                  setResponse(current.id, { selected: next });
                }}
              />
            )}
            {current.type === 'multi' && (
              <p className="form-note multi-hint">多选题：选出所有符合题意的选项，全部选对才计入答对。</p>
            )}
            {current.type === 'fill' && (
              <FillAnswer
                value={responses[current.id]?.text ?? ''}
                onChange={(text) => setResponse(current.id, { text })}
                label={`第 ${index + 1} 题答案`}
                placeholder="填写最终答案"
              />
            )}

            <div className="quiz-actions">
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => {
                  setIndex((value) => Math.max(0, value - 1));
                  setConfirming(false);
                }}
                disabled={index === 0}
              >
                上一题
              </button>
              {index < questions.length - 1 ? (
                <button
                  type="button"
                  className="btn btn--ink"
                  onClick={() => {
                    setIndex((value) => Math.min(questions.length - 1, value + 1));
                    setConfirming(false);
                  }}
                >
                  下一题 <span className="btn-arrow" aria-hidden="true">→</span>
                </button>
              ) : (
                <button type="button" className="btn btn--red" onClick={handleSubmitClick}>
                  提交诊断
                </button>
              )}
            </div>

            {confirming && (
              <div className="submit-confirm" role="alert">
                <strong>确认提交诊断？</strong>
                <p>
                  {unanswered > 0
                    ? `还有 ${unanswered} 道题未作答，未作答的题会按错误记录并进入错题本。`
                    : '所有题目都已作答。提交后将生成诊断报告与 14 天修复计划。'}
                </p>
                <div className="btn-row">
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => setConfirming(false)}
                  >
                    返回检查
                  </button>
                  <button type="button" className="btn btn--red btn--sm" onClick={submitDiagnostic}>
                    确认提交
                  </button>
                </div>
              </div>
            )}
          </article>
        )}

        <div className="diagnostic-dots" aria-label="题目导航">
          {questions.map((question, questionIndex) => (
            <button
              type="button"
              key={question.id}
              className={`diagnostic-dot${answered(question, responses[question.id]) ? ' is-answered' : ''}${
                questionIndex === index ? ' is-current' : ''
              }`}
              onClick={() => {
                setIndex(questionIndex);
                setConfirming(false);
              }}
              aria-label={`第 ${questionIndex + 1} 题${answered(question, responses[question.id]) ? '，已作答' : '，未作答'}`}
              aria-current={questionIndex === index ? 'step' : undefined}
            >
              {questionIndex + 1}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const displayResult = result ?? savedDiagnostic;
  if (!displayResult) {
    return (
      <div className="empty-state">
        <strong>还没有诊断报告</strong>
        <p>完成诊断后，这里会显示你的等级、模块表现和 14 天修复计划。</p>
        <button type="button" className="btn btn--ink" onClick={startQuiz}>
          开始诊断
        </button>
      </div>
    );
  }

  const level = diagnosticLevel(displayResult.percent);
  const weakest = weakestModules(displayResult.byModule, 3) as ModuleId[];
  const wrongQuestions = displayResult.wrongIds
    .map((id) => questions.find((question) => question.id === id))
    .filter((question): question is QuestionView => Boolean(question));
  const justSubmitted = Boolean(result);

  return (
    <div className="diagnostic-app diagnostic-report">
      <section className="report-hero">
        <div className="report-hero__copy">
          <span className="eyebrow">Diagnostic report</span>
          <span className={`report-level-tag report-level-tag--${level.grade}`}>{level.label}</span>
          <h2>{level.title}</h2>
          <p>{level.description}</p>
          <div className="report-stat-row">
            <div>
              <strong>{displayResult.percent}%</strong>
              <span>本次正确率</span>
            </div>
            <div>
              <strong>
                {displayResult.correct}/{displayResult.total}
              </strong>
              <span>答对题数</span>
            </div>
            <div>
              <strong>{weakest.length}</strong>
              <span>优先修复模块</span>
            </div>
          </div>
          <div className="btn-row">
            <a className="btn btn--ink" href={joinUrl(baseUrl, 'practice/')}>
              去专项训练
            </a>
            <button type="button" className="btn btn--ghost" onClick={startQuiz}>
              重新诊断
            </button>
            <a className="btn btn--ghost" href={joinUrl(baseUrl, 'path/')}>
              看满分路线
            </a>
          </div>
        </div>
        <div className="score-orbit" aria-label={`诊断正确率 ${displayResult.percent}%`}>
          <svg viewBox="0 0 180 180" aria-hidden="true">
            <circle cx="90" cy="90" r="72" className="orbit-track"></circle>
            <circle
              cx="90"
              cy="90"
              r="72"
              className="orbit-value"
              style={{ strokeDasharray: `${displayResult.percent * 4.52} 452` }}
            ></circle>
          </svg>
          <div className="score-orbit__content">
            <strong>{displayResult.percent}</strong>
            <span>诊断正确率</span>
          </div>
          <span className="score-orbit__stamp">诊断</span>
        </div>
      </section>

      <div className="report-grid">
        <section className="report-card panel">
          <div className="report-card__head">
            <div>
              <span className="eyebrow">Tier breakdown</span>
              <h3>基础 / 中档表现</h3>
            </div>
          </div>
          <div className="tier-bars">
            {(['basic', 'medium'] as const).map((tier) => {
              const stats = displayResult.byTier[tier];
              const percent = stats.total ? Math.round((stats.correct / stats.total) * 100) : 0;
              return (
                <div className="tier-row" key={tier}>
                  <div className="tier-row__label">
                    <strong>{diagnosticTierLabel(tier)}</strong>
                    <span>
                      {stats.correct}/{stats.total}
                    </span>
                  </div>
                  <div className="tier-row__bar">
                    <span style={{ width: `${percent}%` }}></span>
                  </div>
                  <strong className={`tier-row__percent${percent < 60 ? ' is-low' : ''}`}>{percent}%</strong>
                </div>
              );
            })}
          </div>
          <p className="report-insight">
            {displayResult.byTier.basic.correct < displayResult.byTier.basic.total
              ? '基础层仍有失分，先回到对应微课把概念、条件和基础题补稳，再攻压轴。'
              : '基础层表现稳定。接下来把中档题的模型识别、计算稳定性和规范表达固化下来。'}
          </p>
        </section>

        <section className="report-card panel">
          <div className="report-card__head">
            <div>
              <span className="eyebrow">Module map</span>
              <h3>模块表现</h3>
            </div>
            <span className="muted">按诊断顺序排列</span>
          </div>
          <div className="diagnostic-module-list">
            {displayResult.byModule.map((item) => {
              const percent = item.total ? Math.round((item.correct / item.total) * 100) : 0;
              return (
                <div className="diagnostic-module-row" key={item.moduleId}>
                  <span className="diagnostic-module-row__glyph">{getModule(item.moduleId).glyph}</span>
                  <span className="diagnostic-module-row__name">{getModule(item.moduleId).title}</span>
                  <span className="diagnostic-module-row__score">
                    {item.correct}/{item.total}
                  </span>
                  <span className={`diagnostic-module-row__bar${percent < 60 ? ' is-low' : ''}`}>
                    <i style={{ width: `${percent}%` }}></i>
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className="seven-day panel fourteen-day">
        <div className="section-header">
          <div className="section-header__copy">
            <span className="eyebrow">14-day repair plan</span>
            <h3>接下来 14 天，只做这条修复路线</h3>
          </div>
          <p className="section-header__aside">
            每天 25–40 分钟。优先修复诊断中最弱的三个模块：{weakest.map((id) => getModule(id).title).join('、')}；
            第 12 天用仿真卷检验，第 14 天重新诊断。
          </p>
        </div>
        <div className="plan-list">
          {displayResult.plan.map((day) => (
            <a key={day.day} className="plan-row" href={joinUrl(baseUrl, day.href)}>
              <span className="plan-day">D{String(day.day).padStart(2, '0')}</span>
              <span className="plan-main">
                <strong>{day.title}</strong>
                <span>{day.description}</span>
              </span>
              <span className="plan-meta">
                {day.minutes} 分钟
                <span aria-hidden="true">↗</span>
              </span>
            </a>
          ))}
        </div>
      </section>

      {wrongQuestions.length > 0 && (
        <section className="wrong-review panel">
          <div className="section-header">
            <div className="section-header__copy">
              <span className="eyebrow">Review before retry</span>
              <h3>错题回顾（{wrongQuestions.length} 题）</h3>
            </div>
            <p className="section-header__aside">
              {justSubmitted
                ? '错题已自动加入错题本，默认错因为「待归因」。先看题目，再展开解析。'
                : '先看题目，再展开解析。错因可在错题本中补充。'}
            </p>
          </div>
          <div className="wrong-review-list">
            {wrongQuestions.map((question, wrongIndex) => (
              <details className="wrong-review-item" key={question.id}>
                <summary>
                  <span>错题 {wrongIndex + 1}</span>
                  <span>
                    {question.id} · {getModule(question.moduleId).title}
                  </span>
                  <span aria-hidden="true">展开解析</span>
                </summary>
                <div className="wrong-review-body">
                  <MathHtml html={question.stemHtml} />
                  <SolutionBlock view={question} result="review" />
                </div>
              </details>
            ))}
          </div>
        </section>
      )}

      <p className="report-footnote">
        诊断根据本次客观题作答生成，不代表正式考试成绩；等级与三阶起点路线对应：≥85% 冲顶区、65%–84% 进阶区、&lt;65% 筑基区。
        {MODULES.length} 个模块的长期状态会随训练记录更新。
      </p>
    </div>
  );
}
