import { useMemo, useState } from 'react';
import { getModule } from '../data/modules';
import type { QuestionView } from '../data/types';
import { formatDateTime, relativeDayLabel, toDateKey } from '../lib/date';
import { gradeObjective } from '../lib/quiz';
import {
  DEFAULT_ERROR_TYPE,
  ERROR_TYPES,
  REVIEW_INTERVAL_DAYS,
  REVIEW_HINTS,
  REVIEW_LABELS,
  dueMistakes,
  errorTypeLabel,
  isMistakeDue,
  reviewStageLabel,
} from '../lib/review';
import {
  recordAttempt,
  removeMistake,
  reviewMistake,
  setMistakeErrorType,
} from '../lib/storage';
import type { MistakeRecord, QuestionResponse, ReviewGrade } from '../lib/types';
import { useMistakes, useProgress } from './hooks';
import {
  ChoiceOptions,
  FillAnswer,
  MathHtml,
  SolutionBlock,
  type ResultTone,
} from './question/QuestionParts';

interface Props {
  questions: QuestionView[];
  baseUrl: string;
}

type CheckState = 'correct' | 'partial' | 'incorrect' | null;
type Filter = 'due' | 'all' | 'unclassified';

function joinUrl(baseUrl: string, path: string): string {
  return `${baseUrl}${path.replace(/^\/+/, '')}`;
}

const TYPE_LABELS: Record<string, string> = {
  single: '单选题',
  multi: '多选题',
  fill: '填空题',
  solve: '解答题',
};

function toneOf(checked: CheckState): ResultTone {
  if (checked === 'correct') return 'correct';
  if (checked === 'partial') return 'partial';
  if (checked === 'incorrect') return 'incorrect';
  return 'review';
}

function ReviewCard({
  record,
  question,
  index,
  todayKey,
  onReviewed,
  onRemove,
}: {
  record: MistakeRecord;
  question: QuestionView;
  index: number;
  todayKey: string;
  onReviewed: (message: string) => void;
  onRemove: () => void;
}) {
  const [response, setResponse] = useState<QuestionResponse>({});
  const [checked, setChecked] = useState<CheckState>(null);
  const [solveRevealed, setSolveRevealed] = useState(false);

  const due = isMistakeDue(record);
  const revealed = checked !== null || solveRevealed;

  const canCheck =
    question.type === 'single' || question.type === 'multi'
      ? Boolean(response.selected && response.selected.length > 0)
      : question.type === 'fill'
        ? Boolean(response.text?.trim())
        : true;

  const check = () => {
    if (question.type === 'solve') {
      setSolveRevealed(true);
      return;
    }
    const graded = gradeObjective(question, response);
    if (graded.status === 'pending') return;
    setChecked(graded.status);
  };

  const grade = (value: ReviewGrade) => {
    const next = reviewMistake(record.questionId, value);
    const updated = next.items[record.questionId];
    recordAttempt(record.questionId, value === 'good');
    const nextLabel = updated ? relativeDayLabel(updated.nextReviewAt) : '';
    onReviewed(
      value === 'good'
        ? `已掌握。下一关间隔 ${updated ? REVIEW_INTERVAL_DAYS[updated.stage] : ''} 天，下次复习：${nextLabel}。`
        : value === 'hard'
          ? `有进步。保持当前关卡，下次复习：${nextLabel}。`
          : `还不会。回到第 1 关，下次复习：${nextLabel}。`,
    );
  };

  return (
    <article className="review-card paper-card">
      <header className="review-card__head">
        <div className="review-card__index">
          <span>{String(index + 1).padStart(2, '0')}</span>
          <div>
            <span className="tag tag--gold">{getModule(question.moduleId).title}</span>
            <span className="tag">{reviewStageLabel(record.stage)}</span>
            <span className="tag">{TYPE_LABELS[question.type] ?? question.type}</span>
            {!due && <span className="tag tag--blue">未到期 · 提前复习</span>}
          </div>
        </div>
        <div className="review-card__due">
          <span>下次复习</span>
          <strong className={record.nextReviewAt <= todayKey ? 'is-due' : ''}>
            {relativeDayLabel(record.nextReviewAt)}
          </strong>
        </div>
      </header>

      <div className="review-card__stem">
        <MathHtml html={question.stemHtml} />
      </div>

      <div className="review-card__answer-area">
        {(question.type === 'single' || question.type === 'multi') && (
          <ChoiceOptions
            view={question}
            selected={response.selected ?? []}
            onSelect={(choiceIndex) => {
              if (question.type === 'single') {
                setResponse({ selected: [choiceIndex] });
              } else {
                const existing = response.selected ?? [];
                const next = existing.includes(choiceIndex)
                  ? existing.filter((item) => item !== choiceIndex)
                  : [...existing, choiceIndex].sort((a, b) => a - b);
                setResponse({ selected: next });
              }
              setChecked(null);
            }}
            disabled={revealed}
            reveal={revealed}
          />
        )}
        {question.type === 'multi' && !revealed && (
          <p className="form-note multi-hint">多选题：全部选对才判定为“已做对”；少选会提示部分正确。</p>
        )}
        {question.type === 'fill' && (
          <FillAnswer
            value={response.text ?? ''}
            onChange={(text) => {
              setResponse({ text });
              setChecked(null);
            }}
            onSubmit={check}
            disabled={revealed}
            label="重做答案"
            placeholder="先独立重做，再对答案"
          />
        )}
        {question.type === 'solve' && !solveRevealed && (
          <div className="review-solve-note">
            <p>先在纸上完整重做一遍，再展开参考答案与评分点，对照给分。</p>
          </div>
        )}

        {!revealed && (
          <div className="review-check-row">
            <button type="button" className="btn btn--ink btn--sm" onClick={check} disabled={!canCheck}>
              {question.type === 'solve' ? '查看答案与评分点' : '检查重做'}
            </button>
            {checked === 'incorrect' && (
              <span className="review-check-note">这次还没有做对，先看解析，再决定复习等级。</span>
            )}
            {checked === 'partial' && (
              <span className="review-check-note">少选且无错选，接近做对；对照解析把漏选的选项弄懂。</span>
            )}
            {checked === 'correct' && (
              <span className="review-check-note">这次做对了。看完解析后，再给自己的掌握程度评级。</span>
            )}
          </div>
        )}

        {revealed && (
          <details className="review-solution" open={checked === 'incorrect' || checked === 'partial' || checked === 'correct'}>
            <summary>答案与解析</summary>
            <SolutionBlock view={question} result={toneOf(checked)} />
          </details>
        )}
      </div>

      <div className="review-card__options">
        <div className="review-error-type">
          <span className="field-label">错因归类</span>
          <div className="review-error-chips">
            {ERROR_TYPES.map((type) => (
              <button
                type="button"
                key={type.id}
                className={`error-chip${record.errorType === type.id ? ' is-selected' : ''}`}
                title={type.description}
                onClick={() => setMistakeErrorType(record.questionId, type.id)}
                aria-pressed={record.errorType === type.id}
              >
                {type.label}
              </button>
            ))}
          </div>
          <p className="form-note">
            当前归因：{errorTypeLabel(record.errorType)}。
            {record.errorType === DEFAULT_ERROR_TYPE ? ' 建议在完成本次重做后选一个具体错因。' : ''}
          </p>
        </div>
        <div className="review-card__actions">
          <div className="review-grade-actions">
            <span>{revealed ? '本次掌握程度' : '先重做并核对解析，再评级'}</span>
            <div className="btn-row">
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => grade('again')}
                disabled={!revealed}
                title={REVIEW_HINTS.again}
              >
                {REVIEW_LABELS.again}
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => grade('hard')}
                disabled={!revealed}
                title={REVIEW_HINTS.hard}
              >
                {REVIEW_LABELS.hard}
              </button>
              <button
                type="button"
                className="btn btn--green btn--sm"
                onClick={() => grade('good')}
                disabled={!revealed}
                title={REVIEW_HINTS.good}
              >
                {REVIEW_LABELS.good}
              </button>
            </div>
          </div>
          <button type="button" className="text-link review-remove" onClick={onRemove}>
            从错题本移除
          </button>
        </div>
      </div>

      <footer className="review-card__meta">
        <span>加入时间：{formatDateTime(record.createdAt)}</span>
        <span>
          已复习 {record.reviewCount} 次 · 遗忘 {record.lapses} 次
        </span>
      </footer>
    </article>
  );
}

export default function ReviewApp({ questions, baseUrl }: Props) {
  const { mistakes, mounted } = useMistakes();
  const { progress } = useProgress();
  const [filter, setFilter] = useState<Filter>('due');
  const [toast, setToast] = useState('');
  const [removedToast, setRemovedToast] = useState('');

  const todayKey = toDateKey(new Date());

  const questionMap = useMemo(
    () => new Map(questions.map((question) => [question.id, question])),
    [questions],
  );

  const records = useMemo(() => {
    if (!mistakes) return [];
    return Object.values(mistakes.items)
      .map((record) => ({ record, question: questionMap.get(record.questionId) }))
      .filter((item): item is { record: MistakeRecord; question: QuestionView } => Boolean(item.question))
      .sort((a, b) => a.record.nextReviewAt.localeCompare(b.record.nextReviewAt));
  }, [mistakes, questionMap]);

  const due = useMemo(() => {
    const dueRecords = dueMistakes(records.map((item) => item.record));
    return dueRecords
      .map((record) => records.find((item) => item.record.questionId === record.questionId))
      .filter((item): item is { record: MistakeRecord; question: QuestionView } => Boolean(item));
  }, [records]);

  const unclassified = useMemo(
    () => records.filter((item) => item.record.errorType === DEFAULT_ERROR_TYPE),
    [records],
  );

  const active = filter === 'due' ? due : filter === 'all' ? records : unclassified;
  const reviewedToday = progress
    ? Object.values(progress.attempts).filter((attempt) => attempt.lastAt.slice(0, 10) === todayKey).length
    : 0;

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 3600);
  };

  const handleRemove = (record: MistakeRecord) => {
    if (!window.confirm('把这个错题从错题本移除？历史练习记录不会删除。')) return;
    removeMistake(record.questionId);
    setRemovedToast('已从错题本移除。');
    window.setTimeout(() => setRemovedToast(''), 2500);
  };

  if (!mounted || !mistakes) {
    return <div className="mock-loading">正在读取本机错题本…</div>;
  }

  return (
    <div className="review-app">
      <section className="review-overview paper-card">
        <div className="review-overview__copy">
          <span className="eyebrow">Spaced review</span>
          <h2>错题不是收藏，是下一次要重做的事</h2>
          <p>
            按 1、3、7、21、45 天的间隔复习。每次重做并核对解析后，给掌握程度一个诚实判断，
            系统会自动安排下一次出现时间；错因归类会告诉你漏洞到底在哪一类。
          </p>
          <div className="review-overview__stats">
            <div>
              <strong>{due.length}</strong>
              <span>今日待复习</span>
            </div>
            <div>
              <strong>{records.length}</strong>
              <span>错题本总数</span>
            </div>
            <div>
              <strong>{unclassified.length}</strong>
              <span>待归因</span>
            </div>
            <div>
              <strong>{reviewedToday}</strong>
              <span>今日已练题</span>
            </div>
          </div>
        </div>
        <div className="review-intervals" aria-label="间隔复习节奏">
          {REVIEW_INTERVAL_DAYS.map((days, index) => (
            <div key={days} className="review-interval">
              <span>{index + 1}</span>
              <strong>{days}</strong>
              <small>天</small>
            </div>
          ))}
        </div>
      </section>

      <div className="review-toolbar">
        <div className="segmented segmented--wrap" role="group" aria-label="筛选错题">
          <button
            type="button"
            className={filter === 'due' ? 'is-active' : ''}
            onClick={() => setFilter('due')}
            aria-pressed={filter === 'due'}
          >
            今日待复习 ({due.length})
          </button>
          <button
            type="button"
            className={filter === 'all' ? 'is-active' : ''}
            onClick={() => setFilter('all')}
            aria-pressed={filter === 'all'}
          >
            全部错题 ({records.length})
          </button>
          <button
            type="button"
            className={filter === 'unclassified' ? 'is-active' : ''}
            onClick={() => setFilter('unclassified')}
            aria-pressed={filter === 'unclassified'}
          >
            待归因 ({unclassified.length})
          </button>
        </div>
        <a className="text-link" href={joinUrl(baseUrl, 'practice/')}>
          去专项训练 ↗
        </a>
      </div>

      {(toast || removedToast) && (
        <div className="review-toast" role="status">
          <span>{toast || removedToast}</span>
        </div>
      )}

      {records.length === 0 ? (
        <div className="empty-state review-empty">
          <strong>错题本还是空的</strong>
          <p>做错或未拿满分的题会自动进入这里。先去诊断或专项训练，让真实问题暴露出来。</p>
          <div className="btn-row">
            <a className="btn btn--ink" href={joinUrl(baseUrl, 'diagnose/')}>
              开始诊断
            </a>
            <a className="btn btn--ghost" href={joinUrl(baseUrl, 'practice/')}>
              专项训练
            </a>
          </div>
        </div>
      ) : active.length === 0 ? (
        <div className="empty-state review-empty">
          <strong>
            {filter === 'due'
              ? '今天的复习已经清空'
              : filter === 'unclassified'
                ? '所有错题都已归因'
                : '还没有错题'}
          </strong>
          <p>
            {filter === 'due'
              ? '下一批错题还没到期。你可以在“全部错题”里提前复习，或者去做一组新题。'
              : filter === 'unclassified'
                ? '每道错题都已经有具体错因。去做一组新题，或提前复习未到期的错题。'
                : '错题本为空。'}
          </p>
          <div className="btn-row">
            {filter !== 'all' && (
              <button type="button" className="btn btn--ink" onClick={() => setFilter('all')}>
                查看全部错题
              </button>
            )}
            <a className="btn btn--ghost" href={joinUrl(baseUrl, 'practice/')}>
              做一组新题
            </a>
          </div>
        </div>
      ) : (
        <div className="review-list">
          {active.map(({ record, question }, index) => (
            <ReviewCard
              key={record.questionId}
              record={record}
              question={question}
              index={index}
              todayKey={todayKey}
              onReviewed={notify}
              onRemove={() => handleRemove(record)}
            />
          ))}
        </div>
      )}

      <aside className="review-footnote">
        <span className="notice__icon">i</span>
        <p>
          复习安排保存在本机浏览器。换设备或清理浏览器数据前，请先到「学习报告」导出备份。
          三档反馈：还不会回到第 1 关；有进步保持当前关卡；已掌握进入下一关。
        </p>
      </aside>
    </div>
  );
}
