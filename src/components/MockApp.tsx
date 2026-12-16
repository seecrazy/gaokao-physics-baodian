import { useEffect, useMemo, useState } from 'react';
import { getModule } from '../data/modules';
import type { Paper, QuestionView } from '../data/types';
import { formatClock, formatDuration } from '../lib/date';
import { paperEntries, scoreMock } from '../lib/mock';
import {
  addMistake,
  clearMockSession,
  loadMockSession,
  recordAttempt,
  recordMockAttempt,
  saveMockSession,
} from '../lib/storage';
import type { MockResponses, MockSession } from '../lib/types';
import {
  ChoiceOptions,
  FillAnswer,
  MathHtml,
  ScorePointPicker,
  SolutionBlock,
} from './question/QuestionParts';

interface Props {
  paper: Paper;
  questions: QuestionView[];
  baseUrl: string;
}

type Stage = 'intro' | 'exam' | 'grading' | 'report';

const TYPE_LABELS: Record<string, string> = {
  single: '单选题',
  multi: '多选题',
  fill: '填空题',
  solve: '解答题',
};

function joinUrl(baseUrl: string, path: string): string {
  return `${baseUrl}${path.replace(/^\/+/, '')}`;
}

function makeAttemptId(): string {
  return `mock-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function hasAnswer(response: MockResponses[string] | undefined, type: string): boolean {
  if (!response) return false;
  if (type === 'single' || type === 'multi') {
    return Boolean(response.selected && response.selected.length > 0);
  }
  return Boolean(response.text?.trim());
}

function elapsedSessionSeconds(startedAt: string, endedAt: Date = new Date()): number {
  const start = new Date(startedAt).getTime();
  if (Number.isNaN(start)) return 0;
  return Math.max(0, Math.round((endedAt.getTime() - start) / 1000));
}

export default function MockApp({ paper, questions, baseUrl }: Props) {
  const entries = useMemo(() => paperEntries(paper), [paper]);
  const questionMap = useMemo(
    () => new Map(questions.map((question) => [question.id, question])),
    [questions],
  );
  const [stage, setStage] = useState<Stage>('intro');
  const [session, setSession] = useState<MockSession | null>(null);
  const [savedSession, setSavedSession] = useState<MockSession | null>(null);
  const [remaining, setRemaining] = useState(paper.durationMinutes * 60);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [checks, setChecks] = useState<Record<string, number[]>>({});
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const loaded = loadMockSession();
    if (loaded && loaded.paperId === paper.id) {
      setSavedSession(loaded);
      setChecks(loaded.selfChecks ?? {});
      setRemaining(
        Math.max(0, Math.ceil((new Date(loaded.endsAt).getTime() - Date.now()) / 1000)),
      );
      if (loaded.submitted) {
        setSession(loaded);
        setStage(loaded.attemptSaved ? 'report' : 'grading');
      }
    }
    setHydrated(true);
  }, [paper.id]);

  useEffect(() => {
    if (stage !== 'exam' || !session) return;
    const update = () => {
      const seconds = Math.max(0, Math.ceil((new Date(session.endsAt).getTime() - Date.now()) / 1000));
      setRemaining(seconds);
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [stage, session]);

  // 到时自动交卷：剩余时间归零且仍处于考试阶段时触发一次。
  const sessionEndsAt = session?.endsAt;
  const sessionSubmitted = session?.submitted;
  useEffect(() => {
    if (stage !== 'exam' || !session || sessionSubmitted || remaining > 0) return;
    const next: MockSession = {
      ...session,
      submitted: true,
      submittedAt: new Date().toISOString(),
    };
    setSession(next);
    saveMockSession(next);
    setConfirmSubmit(false);
    setStage('grading');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, stage, sessionSubmitted, sessionEndsAt]);

  const persist = (next: MockSession) => {
    setSession(next);
    saveMockSession(next);
  };

  const beginNewPaper = () => {
    const now = new Date();
    const next: MockSession = {
      version: 1,
      attemptId: makeAttemptId(),
      paperId: paper.id,
      startedAt: now.toISOString(),
      endsAt: new Date(now.getTime() + paper.durationMinutes * 60 * 1000).toISOString(),
      answers: {},
      selfScores: {},
      selfChecks: {},
      submitted: false,
    };
    saveMockSession(next);
    setSavedSession(null);
    setSession(next);
    setChecks({});
    setRemaining(paper.durationMinutes * 60);
    setCurrentIndex(0);
    setConfirmSubmit(false);
    setConfirmRestart(false);
    setStage('exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startPaper = () => {
    if (savedSession && !savedSession.submitted) {
      setConfirmRestart(true);
      return;
    }
    beginNewPaper();
  };

  const resumePaper = () => {
    if (!savedSession) return;
    setSession(savedSession);
    setChecks(savedSession.selfChecks ?? {});
    setRemaining(Math.max(0, Math.ceil((new Date(savedSession.endsAt).getTime() - Date.now()) / 1000)));
    setStage(savedSession.submitted ? (savedSession.attemptSaved ? 'report' : 'grading') : 'exam');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateAnswer = (questionId: string, value: MockResponses[string]) => {
    if (!session || session.submitted) return;
    persist({
      ...session,
      answers: { ...session.answers, [questionId]: value },
    });
  };

  const markSubmitted = () => {
    if (!session) return;
    const next: MockSession = {
      ...session,
      submitted: true,
      submittedAt: new Date().toISOString(),
    };
    persist(next);
    setConfirmSubmit(false);
    setStage('grading');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleCheck = (questionId: string, pointIndex: number) => {
    if (!session) return;
    setChecks((previous) => {
      const list = previous[questionId] ?? [];
      const nextList = list.includes(pointIndex)
        ? list.filter((item) => item !== pointIndex)
        : [...list, pointIndex].sort((a, b) => a - b);
      const nextChecks = { ...previous, [questionId]: nextList };
      persist({ ...session, selfChecks: nextChecks });
      return nextChecks;
    });
  };

  const confirmSolve = (question: QuestionView, points: number) => {
    if (!session) return;
    const selected = checks[question.id] ?? [];
    const sum = selected.reduce(
      (total, pointIndex) => total + (question.scoringPointsHtml?.[pointIndex]?.score ?? 0),
      0,
    );
    persist({
      ...session,
      selfChecks: checks,
      selfScores: { ...session.selfScores, [question.id]: Math.min(points, Math.max(0, sum)) },
    });
  };

  const result = useMemo(
    () => (session ? scoreMock(paper, questions, session.answers, session.selfScores) : null),
    [session, paper, questions],
  );

  const answeredCount = useMemo(() => {
    const active = session ?? savedSession;
    if (!active) return 0;
    return entries.filter((entry) => {
      const question = questionMap.get(entry.questionId);
      if (!question) return false;
      return hasAnswer(active.answers[entry.questionId], question.type);
    }).length;
  }, [entries, questionMap, session, savedSession]);

  const currentEntry = entries[currentIndex];
  const currentQuestion = currentEntry ? questionMap.get(currentEntry.questionId) : undefined;
  const currentSection = currentEntry
    ? paper.sections.find((section) => section.id === currentEntry.sectionId)
    : undefined;
  const currentAnswer = currentEntry && session ? session.answers[currentEntry.questionId] : undefined;
  const solveEntries = entries.filter((entry) => questionMap.get(entry.questionId)?.type === 'solve');
  const solvePointsTotal = solveEntries.reduce((sum, entry) => sum + entry.points, 0);
  const objectiveMax = paper.totalScore - solvePointsTotal;

  const finalize = () => {
    if (!session || !result) return;
    if (result.pendingSolveIds.length > 0) return;
    const next: MockSession = { ...session, attemptSaved: true };
    saveMockSession(next);
    setSession(next);

    if (!session.attemptSaved) {
      const completedAt = new Date();
      const durationSeconds = Math.min(
        paper.durationMinutes * 60,
        elapsedSessionSeconds(session.startedAt, completedAt),
      );
      recordMockAttempt({
        attemptId: session.attemptId,
        paperId: paper.id,
        paperTitle: paper.title,
        startedAt: session.startedAt,
        completedAt: completedAt.toISOString(),
        durationSeconds,
        score: result.total,
        maxScore: result.maxScore,
        percent: result.percent,
        byModule: result.byModule,
        wrongIds: result.wrongIds,
      });
      for (const score of result.questionScores) {
        const question = questionMap.get(score.questionId);
        if (!question) continue;
        recordAttempt(question.id, score.awarded >= score.points, completedAt);
        if (score.awarded < score.points) addMistake(question.id, question.moduleId);
      }
    }
    setStage('report');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const restart = () => {
    clearMockSession();
    setSession(null);
    setSavedSession(null);
    setChecks({});
    setStage('intro');
    setRemaining(paper.durationMinutes * 60);
    setCurrentIndex(0);
    setConfirmSubmit(false);
    setConfirmRestart(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!hydrated) {
    return <div className="mock-loading">正在准备模考试卷…</div>;
  }

  if (stage === 'intro') {
    return (
      <div className="mock-intro">
        <section className="mock-paper-cover paper-card">
          <div className="mock-cover-stripe" aria-hidden="true"></div>
          <div className="mock-cover-head">
            <div>
              <span className="eyebrow">Timed mock · 100 分制</span>
              <h1>{paper.title}</h1>
              <p>{paper.subtitle}</p>
            </div>
            <div className="mock-seal" aria-hidden="true">
              <span>满分</span>
              <span>考场</span>
            </div>
          </div>
          <div className="mock-meta-strip">
            <div>
              <strong>{entries.length}</strong>
              <span>道题</span>
            </div>
            <div>
              <strong>{paper.totalScore}</strong>
              <span>分满分</span>
            </div>
            <div>
              <strong>{paper.durationMinutes}</strong>
              <span>分钟</span>
            </div>
            <div>
              <strong>{solveEntries.length}</strong>
              <span>道自评解答题</span>
            </div>
          </div>
          <p className="mock-intro-copy">{paper.intro}</p>
          <div className="mock-rule-grid">
            <div>
              <span>01</span>
              <strong>一次连续完成</strong>
              <p>中途离开会自动保存，回来可以继续计时答卷；关闭页面不会停止倒计时。</p>
            </div>
            <div>
              <span>02</span>
              <strong>客观题自动判分</strong>
              <p>单选、多选、填空交卷后立即出结果；多选少选且无错选得一半分。</p>
            </div>
            <div>
              <span>03</span>
              <strong>解答题逐条自评</strong>
              <p>实验题与计算题交卷后按评分点勾选自评，未确认前显示「待自评」，不计入总分。</p>
            </div>
          </div>
          <div className="mock-start-row">
            {savedSession && !savedSession.submitted ? (
              <>
                <div className="mock-resume">
                  <strong>上次模考尚未交卷</strong>
                  <span>
                    剩余 {formatClock(remaining)} · 已作答 {answeredCount}/{entries.length}
                  </span>
                </div>
                <div className="btn-row">
                  <button type="button" className="btn btn--ink btn--lg" onClick={resumePaper}>
                    继续答卷
                  </button>
                  <button type="button" className="btn btn--ghost" onClick={startPaper}>
                    重新开始
                  </button>
                </div>
              </>
            ) : (
              <button type="button" className="btn btn--ink btn--lg" onClick={startPaper}>
                开始计时答卷
                <span className="btn-arrow" aria-hidden="true">↗</span>
              </button>
            )}
            {savedSession?.submitted && (
              <button type="button" className="text-link" onClick={resumePaper}>
                查看上次模考报告 / 继续自评 ↗
              </button>
            )}
          </div>

          {confirmRestart && (
            <div className="mock-confirm mock-confirm--inline" role="dialog" aria-modal="true" aria-label="确认重新开始">
              <div className="mock-confirm__card">
                <span className="eyebrow">Restart paper</span>
                <h2>重新开始会清空上次未完成的作答</h2>
                <p>计时会从 75:00 重新开始，之前的答案无法恢复。确定要重新开始吗？</p>
                <div className="btn-row">
                  <button type="button" className="btn btn--ghost" onClick={() => setConfirmRestart(false)}>
                    保留上次作答
                  </button>
                  <button type="button" className="btn btn--red" onClick={beginNewPaper}>
                    确认重新开始
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>

        <aside className="mock-intro-aside">
          <div className="panel">
            <span className="eyebrow eyebrow--gold">Before you start</span>
            <h2>把这次当成一次真实考试</h2>
            <ul className="check-list">
              <li>准备好草稿纸、直尺和笔，关闭消息提醒。</li>
              <li>先易后难，单题卡住超过 3 分钟先跳过。</li>
              <li>最后留 5 分钟检查填涂、符号、单位和临界讨论。</li>
              <li>自评解答题时按评分点逐条给分，不要凭感觉放水。</li>
            </ul>
          </div>
          <div className="panel mock-paper-map">
            <span className="eyebrow">Paper structure</span>
            {paper.sections.map((section) => (
              <div key={section.id} className="mock-paper-map__row">
                <div>
                  <strong>{section.title}</strong>
                  <span>{section.instruction}</span>
                </div>
                <em>
                  {section.questionIds.reduce(
                    (total, id) => total + (section.pointsByQuestion[id] ?? 0),
                    0,
                  )}{' '}
                  分
                </em>
              </div>
            ))}
          </div>
        </aside>
      </div>
    );
  }

  if (stage === 'exam' && session) {
    if (!currentEntry || !currentQuestion) {
      return (
        <div className="empty-state">
          <strong>试卷数据不完整</strong>
          <button type="button" className="btn btn--ink" onClick={restart}>
            返回
          </button>
        </div>
      );
    }
    return (
      <div className="mock-exam">
        <header className="mock-toolbar">
          <div className="mock-toolbar__title">
            <span className="eyebrow">Mock exam in progress</span>
            <h1 className="mock-toolbar__paper">{paper.title}</h1>
          </div>
          <div className={`mock-timer${remaining <= 600 ? ' is-urgent' : ''}`} role="timer" aria-live="off">
            <span>剩余时间</span>
            <strong>{formatClock(remaining)}</strong>
          </div>
          <div className="mock-toolbar__progress">
            <span>
              已作答 <strong>{answeredCount}</strong> / {entries.length}
            </span>
            <div className="runner-progress-track">
              <span style={{ width: `${Math.round((answeredCount / entries.length) * 100)}%` }}></span>
            </div>
          </div>
          <button type="button" className="btn btn--red btn--sm" onClick={() => setConfirmSubmit(true)}>
            交卷
          </button>
        </header>

        <div className="mock-exam-layout">
          <main className="mock-exam-main">
            <article className="question-card question-card--mock paper-card">
              <div className="question-meta-row">
                <span className="question-number">第 {currentEntry.number} 题</span>
                <span className="tag tag--gold">{currentSection?.title}</span>
                <span className="tag">{getModule(currentQuestion.moduleId).title}</span>
                <span className="question-type-label">{TYPE_LABELS[currentQuestion.type]}</span>
                <span className="question-points">{currentEntry.points} 分</span>
              </div>

              <MathHtml html={currentQuestion.stemHtml} className="question-stem" />

              {(currentQuestion.type === 'single' || currentQuestion.type === 'multi') && (
                <ChoiceOptions
                  view={currentQuestion}
                  selected={currentAnswer?.selected ?? []}
                  onSelect={(choiceIndex) => {
                    if (currentQuestion.type === 'single') {
                      updateAnswer(currentQuestion.id, { selected: [choiceIndex] });
                      return;
                    }
                    const existing = currentAnswer?.selected ?? [];
                    const next = existing.includes(choiceIndex)
                      ? existing.filter((item) => item !== choiceIndex)
                      : [...existing, choiceIndex].sort((a, b) => a - b);
                    updateAnswer(currentQuestion.id, { selected: next });
                  }}
                />
              )}
              {currentQuestion.type === 'multi' && (
                <p className="form-note multi-hint">
                  多选题：全部选对得 {currentEntry.points} 分，选对但不全得 {currentEntry.points / 2} 分，有错选或不答得 0 分。
                </p>
              )}

              {currentQuestion.type === 'fill' && (
                <FillAnswer
                  value={currentAnswer?.text ?? ''}
                  onChange={(text) => updateAnswer(currentQuestion.id, { text })}
                  label={`第 ${currentEntry.number} 题答案`}
                  placeholder="填写最终答案"
                />
              )}

              {currentQuestion.type === 'solve' && (
                <div className="mock-solve-input">
                  <label className="field-label" htmlFor={`mock-${currentQuestion.id}`}>
                    本题解答过程（可记录关键方程与结果）
                  </label>
                  <textarea
                    id={`mock-${currentQuestion.id}`}
                    className="field-input mock-textarea"
                    value={currentAnswer?.text ?? ''}
                    onChange={(event) => updateAnswer(currentQuestion.id, { text: event.target.value })}
                    placeholder="在纸上完成完整过程；这里可记录关键步骤，交卷后按评分点自评。"
                  />
                  <p className="form-note">本题 {currentEntry.points} 分。解答题不自动判分，交卷后逐条对照评分点自评。</p>
                </div>
              )}

              <footer className="mock-question-footer">
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((value) => Math.max(0, value - 1))}
                >
                  上一题
                </button>
                <span className="form-note">作答自动保存在本机</span>
                {currentIndex < entries.length - 1 ? (
                  <button
                    type="button"
                    className="btn btn--ink btn--sm"
                    onClick={() => setCurrentIndex((value) => Math.min(entries.length - 1, value + 1))}
                  >
                    下一题 <span className="btn-arrow" aria-hidden="true">→</span>
                  </button>
                ) : (
                  <button type="button" className="btn btn--red btn--sm" onClick={() => setConfirmSubmit(true)}>
                    交卷
                  </button>
                )}
              </footer>
            </article>

            {confirmSubmit && (
              <div className="mock-confirm" role="dialog" aria-modal="true" aria-label="确认交卷">
                <div className="mock-confirm__card">
                  <span className="eyebrow">Submit paper</span>
                  <h2>确认现在交卷？</h2>
                  <p>
                    已作答 {answeredCount} / {entries.length} 题，还有 {entries.length - answeredCount}{' '}
                    题未作答。未作答的客观题会按 0 分计，解答题未拿到的评分点不得分。
                  </p>
                  <div className="btn-row">
                    <button type="button" className="btn btn--ghost" onClick={() => setConfirmSubmit(false)}>
                      继续检查
                    </button>
                    <button type="button" className="btn btn--red" onClick={markSubmitted}>
                      确认交卷
                    </button>
                  </div>
                </div>
              </div>
            )}
          </main>

          <aside className="mock-palette paper-card">
            <div className="mock-palette__head">
              <span className="eyebrow eyebrow--gold">Answer sheet</span>
              <strong>答题卡</strong>
            </div>
            {paper.sections.map((section) => {
              const sectionEntries = entries.filter((entry) => entry.sectionId === section.id);
              return (
                <div className="mock-palette__group" key={section.id}>
                  <div className="mock-palette__label">
                    <span>{section.title}</span>
                    <em>{sectionEntries.length} 题</em>
                  </div>
                  <div className="mock-palette__grid">
                    {sectionEntries.map((entry) => {
                      const question = questionMap.get(entry.questionId);
                      const entryIndex = entries.findIndex((item) => item.questionId === entry.questionId);
                      const done = question
                        ? hasAnswer(session.answers[entry.questionId], question.type)
                        : false;
                      return (
                        <button
                          type="button"
                          key={entry.questionId}
                          className={`mock-palette__dot${done ? ' is-done' : ''}${
                            entryIndex === currentIndex ? ' is-current' : ''
                          }`}
                          onClick={() => {
                            setCurrentIndex(entryIndex);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          aria-label={`第 ${entry.number} 题，${done ? '已作答' : '未作答'}`}
                          aria-current={entryIndex === currentIndex ? 'step' : undefined}
                        >
                          {entry.number}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            <div className="mock-palette__legend">
              <span>
                <i className="is-current"></i>当前
              </span>
              <span>
                <i className="is-done"></i>已作答
              </span>
              <span>
                <i></i>未作答
              </span>
            </div>
            <button
              type="button"
              className="btn btn--red mock-palette__submit"
              onClick={() => setConfirmSubmit(true)}
            >
              交卷并自评
            </button>
            <p className="form-note">离开页面不会停止计时；可随时回来继续。</p>
          </aside>
        </div>
      </div>
    );
  }

  if (stage === 'grading' && session && result) {
    const pending = new Set(result.pendingSolveIds);
    return (
      <div className="mock-grading">
        <header className="mock-grading-head">
          <span className="eyebrow">Self assessment</span>
          <h1>客观题已判分，解答题按评分点自评</h1>
          <p>
            客观题得分 <strong>{result.autoScore}</strong> / {objectiveMax} 分。请对照参考答案，
            逐条勾选你在书面过程中拿到的评分点，再点「确认自评」。未确认自评的题显示「待自评」，不计入总分。
          </p>
          <div className="mock-grading-stats">
            <div>
              <strong>{result.autoScore}</strong>
              <span>客观题得分</span>
            </div>
            <div>
              <strong>{pending.size}</strong>
              <span>待自评解答题</span>
            </div>
            <div>
              <strong>{solveEntries.length}</strong>
              <span>解答题总数</span>
            </div>
          </div>
        </header>

        <div className="mock-grading-list">
          {solveEntries.map((entry) => {
            const question = questionMap.get(entry.questionId);
            if (!question) return null;
            const confirmed = typeof session.selfScores[entry.questionId] === 'number';
            const value = confirmed ? session.selfScores[entry.questionId] : 0;
            const selected = checks[entry.questionId] ?? [];
            const pendingSum = selected.reduce(
              (total, pointIndex) => total + (question.scoringPointsHtml?.[pointIndex]?.score ?? 0),
              0,
            );
            const note = session.answers[entry.questionId]?.text?.trim();
            return (
              <article className="grading-card paper-card" key={entry.questionId}>
                <div className="grading-card__head">
                  <div>
                    <span className="question-number">第 {entry.number} 题</span>
                    <span className="tag">{getModule(question.moduleId).title}</span>
                    <span className="tag tag--gold">满分 {entry.points} 分</span>
                    <span className={`grading-state${confirmed ? ' is-confirmed' : ''}`}>
                      {confirmed ? '已确认自评' : '待自评'}
                    </span>
                  </div>
                  <div className={`grading-score${confirmed ? ' is-set' : ''}`}>
                    <strong>{confirmed ? value : '—'}</strong>
                    <span>/ {entry.points}</span>
                  </div>
                </div>
                <MathHtml html={question.stemHtml} className="grading-stem" />
                {note && (
                  <div className="grading-note">
                    <span>你的关键步骤</span>
                    <p>{note}</p>
                  </div>
                )}
                <details className="grading-solution" open={!confirmed}>
                  <summary>对照参考答案与评分点</summary>
                  <SolutionBlock view={question} result="review" />
                </details>
                <div className="grading-controls">
                  <ScorePointPicker
                    points={question.scoringPointsHtml ?? []}
                    checked={selected}
                    onToggle={(pointIndex) => toggleCheck(entry.questionId, pointIndex)}
                  />
                  <div className="grading-confirm-row">
                    <span>
                      勾选评分点合计 <strong>{pendingSum}</strong> / {entry.points} 分
                    </span>
                    <button
                      type="button"
                      className="btn btn--red btn--sm"
                      onClick={() => confirmSolve(question, entry.points)}
                    >
                      {confirmed ? '更新自评' : '确认自评'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="grading-footer paper-card">
          <div>
            <strong>
              当前总分：{result.total} / {result.maxScore}
            </strong>
            <p>
              {pending.size > 0
                ? `还有 ${pending.size} 道解答题待自评，确认后即可生成完整报告。`
                : '所有题目已完成评分，可以生成完整模考报告。'}
            </p>
          </div>
          <div className="btn-row">
            <button type="button" className="btn btn--ghost" onClick={() => setStage('exam')}>
              返回检查试卷
            </button>
            <button
              type="button"
              className="btn btn--ink btn--lg"
              onClick={finalize}
              disabled={pending.size > 0}
            >
              生成模考报告
              <span className="btn-arrow" aria-hidden="true">↗</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (stage === 'report' && session && result) {
    const wrongQuestions = result.wrongIds
      .map((id) => questionMap.get(id))
      .filter((question): question is QuestionView => Boolean(question));
    const duration = elapsedSessionSeconds(
      session.startedAt,
      session.submittedAt ? new Date(session.submittedAt) : new Date(),
    );
    return (
      <div className="mock-report">
        <section className="mock-report-hero">
          <div>
            <span className="eyebrow">Mock report</span>
            <h1>这次模考，暴露了什么？</h1>
            <p>
              分数只是结果。先看用时、模块得分和错题，再决定下一次训练的重点。这份报告与逐题作答已经保存到学习记录。
            </p>
            <div className="btn-row">
              <button type="button" className="btn btn--ink" onClick={restart}>
                再模考一次
              </button>
              <a className="btn btn--ghost" href={joinUrl(baseUrl, 'review/')}>
                去错题本
              </a>
              <a className="btn btn--ghost" href={joinUrl(baseUrl, 'progress/')}>
                查看学习报告
              </a>
            </div>
          </div>
          <div className="mock-score-card">
            <span className="eyebrow eyebrow--gold">Score</span>
            <div className="mock-score-main">
              <strong>{result.total}</strong>
              <span>/ {result.maxScore}</span>
            </div>
            <div className="mock-score-convert">
              <span>得分率</span>
              <em>{result.percent}%</em>
            </div>
            <div className="mock-score-meta">
              <span>客观题 {result.autoScore} 分</span>
              <span>自评 {result.selfScore} 分</span>
              <span>用时约 {formatDuration(Math.min(duration, paper.durationMinutes * 60))}</span>
            </div>
          </div>
        </section>

        <div className="mock-report-grid">
          <section className="report-card panel">
            <div className="report-card__head">
              <div>
                <span className="eyebrow">Module breakdown</span>
                <h2>模块得分</h2>
              </div>
              <span className="muted">本卷共 {entries.length} 题</span>
            </div>
            <div className="mock-module-list">
              {result.byModule.map((item) => {
                const percent = item.maxScore ? Math.round((item.score / item.maxScore) * 100) : 0;
                return (
                  <div className="mock-module-row" key={item.moduleId}>
                    <span className="mock-module-row__glyph">{getModule(item.moduleId).glyph}</span>
                    <span className="mock-module-row__name">{getModule(item.moduleId).title}</span>
                    <span className="mock-module-row__score">
                      {item.score}/{item.maxScore}
                    </span>
                    <span className="mock-module-row__bar">
                      <i style={{ width: `${percent}%` }}></i>
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="report-card panel">
            <div className="report-card__head">
              <div>
                <span className="eyebrow">Action plan</span>
                <h2>下一步</h2>
              </div>
            </div>
            <div className="mock-advice-list">
              <div>
                <strong>
                  {result.wrongIds.length > 0 ? `${result.wrongIds.length} 道题需要复盘` : '本次全部拿满'}
                </strong>
                <p>
                  {result.wrongIds.length > 0
                    ? '未拿满分的题已加入错题本。先看“卡住或写漏的那一步”，再做同类变式。'
                    : '不要只满足于这一次。换一段时间再测一次，验证稳定性。'}
                </p>
              </div>
              <div>
                <strong>自评是否偏松？</strong>
                <p>解答题的自评要按评分点给分；步骤缺失、原始方程没写、单位遗漏都应扣分。</p>
              </div>
              <div>
                <strong>下一次重点</strong>
                <p>
                  {result.percent >= 90
                    ? '压缩基础题用时，把时间留给检查与压轴讨论。'
                    : result.percent >= 75
                      ? '把中档题过程写全，同时训练 3 分钟卡题止损。'
                      : '先回到基础模块，把送分题和计算稳定性补起来。'}
                </p>
              </div>
            </div>
          </section>
        </div>

        <section className="mock-scoring-table panel">
          <div className="section-header">
            <div className="section-header__copy">
              <span className="eyebrow">Question by question</span>
              <h2>逐题得分与解析</h2>
            </div>
            <p className="section-header__aside">先自己重想一遍失分题，再展开解析与评分点。</p>
          </div>
          <div className="mock-wrong-grid">
            {result.questionScores.map((score) => {
              const question = questionMap.get(score.questionId);
              const entry = entries.find((item) => item.questionId === score.questionId);
              if (!question || !entry) return null;
              return (
                <details
                  className={`mock-wrong-item${score.awarded >= score.points ? ' is-full' : ''}`}
                  key={score.questionId}
                >
                  <summary>
                    <span>
                      第 {entry.number} 题 · {getModule(question.moduleId).title}
                    </span>
                    <span>
                      {score.awarded} / {score.points} 分
                    </span>
                    <span aria-hidden="true">展开</span>
                  </summary>
                  <MathHtml html={question.stemHtml} />
                  <SolutionBlock view={question} result="review" awarded={score.awarded} />
                </details>
              );
            })}
          </div>
        </section>

        {wrongQuestions.length > 0 && (
          <section className="mock-wrong-list panel">
            <div className="section-header">
              <div className="section-header__copy">
                <span className="eyebrow">Wrong answers</span>
                <h2>本卷需要复盘的题</h2>
              </div>
              <p className="section-header__aside">
                {wrongQuestions.length} 道题已加入错题本，默认错因为「待归因」。先重做，再看解析。
              </p>
            </div>
            <div className="mock-wrong-grid">
              {wrongQuestions.map((question) => (
                <details className="mock-wrong-item" key={question.id}>
                  <summary>
                    <span>{getModule(question.moduleId).title}</span>
                    <span>{question.id}</span>
                    <span aria-hidden="true">展开</span>
                  </summary>
                  <MathHtml html={question.stemHtml} />
                  <SolutionBlock view={question} result="review" />
                </details>
              ))}
            </div>
          </section>
        )}

        <p className="report-footnote">
          模考分数用于训练定位，不代表正式考试成绩。本次作答已写入学习记录，可在「学习报告」查看历史模考与导出备份。
        </p>
      </div>
    );
  }

  return (
    <div className="empty-state">
      <strong>模考试卷尚未准备好</strong>
      <p>刷新页面或重新进入模考。</p>
      <button type="button" className="btn btn--ink" onClick={restart}>
        返回模考首页
      </button>
    </div>
  );
}
