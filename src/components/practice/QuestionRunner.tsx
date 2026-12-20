import { useEffect, useMemo, useRef, useState } from 'react';
import { getModule } from '../../data/modules';
import ScratchPad from '../ScratchPad';
import type { QuestionTier, QuestionType, QuestionView } from '../../data/types';
import { diagnosticTierLabel } from '../../lib/diagnostic';
import { gradeObjective } from '../../lib/quiz';
import { addMistake, recordAttempt, setMistakeErrorType } from '../../lib/storage';
import type { QuestionResponse } from '../../lib/types';
import {
  ChoiceOptions,
  ErrorCausePicker,
  FillAnswer,
  MathHtml,
  ScorePointPicker,
  SolutionBlock,
  type ResultTone,
} from '../question/QuestionParts';

interface Outcome {
  status: 'correct' | 'partial' | 'incorrect';
  awarded: number;
}

interface Props {
  questions: QuestionView[];
  baseUrl: string;
  title?: string;
  contextLabel?: string;
  onExit?: () => void;
  onComplete?: () => void;
  completeLabel?: string;
  exitLabel?: string;
  showBackLink?: boolean;
}

const TYPE_LABELS: Record<QuestionType, string> = {
  single: '单选题',
  multi: '多选题',
  fill: '填空题',
  solve: '解答题',
};

function joinUrl(baseUrl: string, path: string): string {
  return `${baseUrl}${path.replace(/^\/+/, '')}`;
}

function toneOf(outcome: Outcome | undefined): ResultTone | undefined {
  if (!outcome) return undefined;
  return outcome.status === 'correct' ? 'correct' : outcome.status === 'partial' ? 'partial' : 'incorrect';
}

function resultLabel(outcome: Outcome | undefined): string {
  if (!outcome) return '待作答';
  if (outcome.status === 'correct') return '已答对';
  if (outcome.status === 'partial') return '部分得分';
  return outcome.status === 'incorrect' && outcome.awarded > 0 ? '部分得分' : '已记录错题';
}

export default function QuestionRunner({
  questions,
  baseUrl,
  title = '专项练习',
  contextLabel = 'Practice',
  onExit,
  onComplete,
  completeLabel = '完成本组练习',
  exitLabel = '返回筛选',
  showBackLink = true,
}: Props) {
  const [activeQuestions, setActiveQuestions] = useState(questions);
  const [index, setIndex] = useState(0);
  const [responses, setResponses] = useState<Record<string, QuestionResponse>>({});
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [checkedPoints, setCheckedPoints] = useState<Record<string, number[]>>({});
  const [solveNotes, setSolveNotes] = useState<Record<string, string>>({});
  const [errorTypes, setErrorTypes] = useState<Record<string, string>>({});
  const [finished, setFinished] = useState(false);
  const recorded = useRef(new Set<string>());
  const completedRef = useRef(false);

  useEffect(() => {
    setActiveQuestions(questions);
  }, [questions]);

  const current = activeQuestions[index];
  const outcome = current ? outcomes[current.id] : undefined;
  const isRevealed = current ? Boolean(revealed[current.id]) : false;
  const answeredCount = Object.keys(outcomes).length;
  const correctCount = Object.values(outcomes).filter((item) => item.status === 'correct').length;
  const partialCount = Object.values(outcomes).filter((item) => item.status === 'partial').length;
  const incorrectCount = answeredCount - correctCount - partialCount;
  const percent = activeQuestions.length ? Math.round((answeredCount / activeQuestions.length) * 100) : 0;
  const response = current ? responses[current.id] : undefined;

  const awardedTotal = useMemo(
    () => Object.values(outcomes).reduce((sum, item) => sum + item.awarded, 0),
    [outcomes],
  );
  const maxTotal = useMemo(
    () => activeQuestions.reduce((sum, question) => sum + question.score, 0),
    [activeQuestions],
  );
  const solveChecked = current ? checkedPoints[current.id] ?? [] : [];
  const solveAwarded = current
    ? solveChecked.reduce((sum, pointIndex) => sum + (current.scoringPointsHtml?.[pointIndex]?.score ?? 0), 0)
    : 0;

  const updateResponse = (next: QuestionResponse) => {
    if (!current) return;
    setResponses((previous) => ({ ...previous, [current.id]: next }));
  };

  const saveAttempt = (question: QuestionView, next: Outcome) => {
    if (recorded.current.has(question.id)) return;
    recorded.current.add(question.id);
    recordAttempt(question.id, next.status === 'correct');
    if (next.status !== 'correct') {
      addMistake(question.id, question.moduleId);
    }
  };

  const commitOutcome = (question: QuestionView, next: Outcome) => {
    setOutcomes((previous) => ({ ...previous, [question.id]: next }));
    saveAttempt(question, next);
  };

  const checkObjective = () => {
    if (!current || current.type === 'solve') return;
    const graded = gradeObjective(current, response);
    if (graded.status === 'pending') return;
    const status = graded.status;
    setRevealed((previous) => ({ ...previous, [current.id]: true }));
    commitOutcome(current, { status, awarded: graded.awarded });
  };

  const revealSolve = () => {
    if (!current) return;
    setRevealed((previous) => ({ ...previous, [current.id]: true }));
  };

  const toggleSolvePoint = (pointIndex: number) => {
    if (!current) return;
    setCheckedPoints((previous) => {
      const list = previous[current.id] ?? [];
      return {
        ...previous,
        [current.id]: list.includes(pointIndex)
          ? list.filter((item) => item !== pointIndex)
          : [...list, pointIndex].sort((a, b) => a - b),
      };
    });
  };

  const evaluateSolve = () => {
    if (!current) return;
    const status = solveAwarded >= current.score ? 'correct' : solveAwarded > 0 ? 'partial' : 'incorrect';
    commitOutcome(current, { status, awarded: solveAwarded });
  };

  const handleErrorType = (type: string) => {
    if (!current) return;
    setErrorTypes((previous) => ({ ...previous, [current.id]: type }));
    setMistakeErrorType(current.id, type);
  };

  const goNext = () => {
    if (index < activeQuestions.length - 1) {
      setIndex((value) => value + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setFinished(true);
    if (!completedRef.current) {
      completedRef.current = true;
      onComplete?.();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetSession = (nextQuestions: QuestionView[]) => {
    setActiveQuestions(nextQuestions);
    setIndex(0);
    setResponses({});
    setOutcomes({});
    setRevealed({});
    setCheckedPoints({});
    setSolveNotes({});
    setErrorTypes({});
    setFinished(false);
    recorded.current = new Set();
    completedRef.current = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const wrongQuestions = activeQuestions.filter((question) => {
    const item = outcomes[question.id];
    return item && item.status !== 'correct';
  });

  if (activeQuestions.length === 0) {
    return (
      <div className="empty-state">
        <strong>这组题目暂时为空</strong>
        <p>换一个模块、难度或题型再试试。</p>
        {onExit && (
          <button type="button" className="btn btn--ink" onClick={onExit}>
            {exitLabel}
          </button>
        )}
      </div>
    );
  }

  const canCheck =
    current?.type === 'single' || current?.type === 'multi'
      ? Boolean(response?.selected && response.selected.length > 0)
      : Boolean(response?.text?.trim());

  if (finished) {
    const accuracy = answeredCount ? Math.round((correctCount / answeredCount) * 100) : 0;
    const scorePercent = maxTotal > 0 ? Math.round((awardedTotal / maxTotal) * 100) : 0;
    return (
      <section className="runner-finish paper-card">
        <span className="finish-stamp" aria-hidden="true">
          完成
        </span>
        <span className="eyebrow">Session complete</span>
        <h2>{title}完成</h2>
        <p className="runner-finish__lead">
          本组共 {activeQuestions.length} 题，完成 {answeredCount} 题，全对 {correctCount} 题，全对率{' '}
          <strong>{accuracy}%</strong>；按得分点计，共拿到{' '}
          <strong>
            {awardedTotal} / {maxTotal} 分
          </strong>
          （{scorePercent}%）。
        </p>
        <div className="runner-finish__stats runner-finish__stats--four">
          <div>
            <strong>{awardedTotal}/{maxTotal}</strong>
            <span>得分 / 满分</span>
          </div>
          <div>
            <strong>{correctCount}</strong>
            <span>全对</span>
          </div>
          <div>
            <strong>{partialCount}</strong>
            <span>部分得分</span>
          </div>
          <div>
            <strong>{incorrectCount}</strong>
            <span>未得分</span>
          </div>
        </div>
        <div className="runner-finish__advice">
          <strong>下一步建议</strong>
          <p>
            {accuracy >= 85
              ? '全对率已经不错。把本组没拿满分的题在错题本里重做一遍，隔天再检验一次。'
              : '先不要急着刷新题。回看解析与评分点，确认失分是概念、模型、计算还是规范表达导致的。'}
          </p>
        </div>
        <div className="btn-row">
          {wrongQuestions.length > 0 && (
            <button type="button" className="btn btn--ink" onClick={() => resetSession(wrongQuestions)}>
              重做未全对的 {wrongQuestions.length} 题
            </button>
          )}
          <button type="button" className={`btn ${wrongQuestions.length > 0 ? 'btn--ghost' : 'btn--ink'}`} onClick={() => resetSession(questions)}>
            再做一组
          </button>
          <a className="btn btn--ghost" href={joinUrl(baseUrl, 'review/')}>
            打开错题本
          </a>
          {onExit && (
            <button type="button" className="btn btn--ghost" onClick={onExit}>
              {exitLabel}
            </button>
          )}
        </div>
        {onComplete && <p className="form-note">本次训练进度已记录。</p>}
      </section>
    );
  }

  return (
    <section className="question-runner">
      <header className="runner-topbar">
        <div className="runner-topbar__copy">
          <span className="eyebrow">{contextLabel}</span>
          <h2 className="runner-title">{title}</h2>
        </div>
        <div className="runner-topbar__progress">
          <div className="runner-progress-copy">
            <span>
              第 <strong>{index + 1}</strong> / {activeQuestions.length} 题
            </span>
            <span>{percent}%</span>
          </div>
          <div className="runner-progress-track">
            <span style={{ width: `${percent}%` }}></span>
          </div>
        </div>
      </header>

      <div className="runner-layout">
        <div className="runner-main">
          {current && (
            <article className="question-card question-card--runner paper-card">
              <div className="question-meta-row">
                <span className="question-number">Q{String(index + 1).padStart(2, '0')}</span>
                <span className={`tag tag--tier tag--${current.tier}`}>
                  {diagnosticTierLabel(current.tier as QuestionTier)}
                </span>
                <span className="tag">{getModule(current.moduleId).title}</span>
                <span className="question-type-label">{TYPE_LABELS[current.type]}</span>
                <span className="question-points">{current.score} 分</span>
                <span
                  className={`answer-state${outcome ? ` answer-state--${outcome.status}` : ''}`}
                >
                  {resultLabel(outcome)}
                </span>
              </div>

              <MathHtml html={current.stemHtml} className="question-stem" />

              {(current.type === 'single' || current.type === 'multi') && (
                <ChoiceOptions
                  view={current}
                  selected={response?.selected ?? []}
                  onSelect={(choiceIndex) => {
                    if (outcome) return;
                    if (current.type === 'single') {
                      updateResponse({ selected: [choiceIndex] });
                      return;
                    }
                    const existing = response?.selected ?? [];
                    const next = existing.includes(choiceIndex)
                      ? existing.filter((item) => item !== choiceIndex)
                      : [...existing, choiceIndex].sort((a, b) => a - b);
                    updateResponse({ selected: next });
                  }}
                  disabled={Boolean(outcome)}
                  reveal={Boolean(outcome)}
                />
              )}
              {current.type === 'multi' && !outcome && (
                <p className="form-note multi-hint">
                  本题为多选题：全部选对得 {current.score} 分，选对但不全得 {current.score / 2} 分，有错选或不答得 0 分。
                </p>
              )}

              {current.type === 'fill' && (
                <div className="fill-answer-wrap">
                  <FillAnswer
                    value={response?.text ?? ''}
                    onChange={(text) => updateResponse({ text })}
                    onSubmit={checkObjective}
                    disabled={Boolean(outcome)}
                    label="填写答案"
                    placeholder="输入最终答案，例如：2 或 5√2"
                  />
                  <p className="form-note">
                    系统会忽略空格、全半角与常见的根号、单位写法差异；结果请以题目要求的有效数字为准。
                  </p>
                </div>
              )}

              {current.type === 'solve' && (
                <div className="solve-answer-area">
                  <label className="field-label" htmlFor={`solve-note-${current.id}`}>
                    先在纸上完整作答，再记录关键步骤或卡点（可留空）
                  </label>
                  <textarea
                    id={`solve-note-${current.id}`}
                    className="field-input solve-note-input"
                    value={solveNotes[current.id] ?? ''}
                    onChange={(event) =>
                      setSolveNotes((previous) => ({ ...previous, [current.id]: event.target.value }))
                    }
                    placeholder="例如：规定向右为正，写出动量守恒方程，求出共同速度……"
                    disabled={Boolean(outcome)}
                  />
                </div>
              )}

              {!outcome && (
                <div className="question-actions">
                  {current.type === 'solve' ? (
                    !isRevealed ? (
                      <button type="button" className="btn btn--ink" onClick={revealSolve}>
                        查看答案与评分点
                      </button>
                    ) : (
                      <div className="self-evaluate self-evaluate--points">
                        <p>逐条对照你的书面过程，勾选已经拿到的评分点，再确认自评：</p>
                        <ScorePointPicker
                          points={current.scoringPointsHtml ?? []}
                          checked={solveChecked}
                          onToggle={toggleSolvePoint}
                        />
                        <div className="self-evaluate__confirm">
                          <span>
                            自评得分 <strong>{solveAwarded}</strong> / {current.score} 分
                          </span>
                          <button type="button" className="btn btn--red" onClick={evaluateSolve}>
                            确认自评
                          </button>
                        </div>
                      </div>
                    )
                  ) : (
                    <button
                      type="button"
                      className="btn btn--ink"
                      onClick={checkObjective}
                      disabled={!canCheck}
                    >
                      检查答案
                    </button>
                  )}
                </div>
              )}

              {isRevealed && current.type !== 'solve' && (
                <SolutionBlock view={current} result={toneOf(outcome)} awarded={outcome?.awarded} />
              )}

              {isRevealed && current.type === 'solve' && (
                <SolutionBlock
                  view={current}
                  result={toneOf(outcome) ?? 'review'}
                  awarded={outcome?.awarded}
                />
              )}

              {outcome && outcome.status !== 'correct' && (
                <ErrorCausePicker
                  value={errorTypes[current.id] ?? 'unclassified'}
                  onChange={handleErrorType}
                />
              )}

              <footer className="question-footer">
                <div className="question-footer__nav">
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => setIndex((value) => Math.max(0, value - 1))}
                    disabled={index === 0}
                  >
                    上一题
                  </button>
                  {outcome ? (
                    <button type="button" className="btn btn--ink" onClick={goNext}>
                      {index === activeQuestions.length - 1 ? completeLabel : '下一题'}
                      <span className="btn-arrow" aria-hidden="true">→</span>
                    </button>
                  ) : (
                    <span className="question-footer__hint">作答并确认后继续</span>
                  )}
                </div>
                {showBackLink && onExit && (
                  <button type="button" className="text-link" onClick={onExit}>
                    {exitLabel}
                  </button>
                )}
              </footer>
            </article>
          )}
        </div>

        <aside className="runner-side paper-card">
          <div className="runner-side__head">
            <span className="eyebrow eyebrow--gold">Progress</span>
            <strong>本组进度</strong>
          </div>
          <div className="runner-dots" aria-label="题目进度">
            {activeQuestions.map((question, questionIndex) => {
              const item = outcomes[question.id];
              return (
                <button
                  key={question.id}
                  type="button"
                  className={`runner-dot${questionIndex === index ? ' is-current' : ''}${
                    item ? ` is-${item.status}` : ''
                  }`}
                  onClick={() => setIndex(questionIndex)}
                  aria-label={`第 ${questionIndex + 1} 题，${resultLabel(item)}`}
                  aria-current={questionIndex === index ? 'step' : undefined}
                >
                  {questionIndex + 1}
                </button>
              );
            })}
          </div>
          <div className="runner-score">
            <div>
              <strong>{correctCount}</strong>
              <span>全对</span>
            </div>
            <div>
              <strong>{partialCount}</strong>
              <span>部分得分</span>
            </div>
            <div>
              <strong>{incorrectCount}</strong>
              <span>未得分</span>
            </div>
          </div>
          <div className="runner-score-total">
            <span>当前得分</span>
            <strong>
              {awardedTotal} / {maxTotal}
            </strong>
          </div>
          <div className="notice">
            <span className="notice__icon">!</span>
            <p>未拿满分的题会自动加入错题本，并按 1、3、7、21、45 天安排复习。</p>
          </div>
        </aside>
      </div>
      <ScratchPad storageKey={`practice:${current?.id ?? 'none'}`} label="草稿纸" />
    </section>
  );
}
