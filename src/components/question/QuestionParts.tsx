import type { ReactNode } from 'react';
import type { QuestionView, ScoringPointView } from '../../data/types';
import { formatChoiceLetter } from '../../lib/quiz';
import { ERROR_TYPES } from '../../lib/review';

export type ResultTone = 'correct' | 'partial' | 'incorrect' | 'review';

const RESULT_COPY: Record<ResultTone, { label: string; note: string }> = {
  correct: { label: '答对了', note: '把方法保留下来，再试一道变式。' },
  partial: { label: '部分得分', note: '少选无错选拿到一半分；把没把握的选项弄懂，下次拿满分。' },
  incorrect: { label: '这次没做对', note: '先找“卡住或想错的那一步”，不要只抄答案。' },
  review: { label: '参考答案', note: '先独立想一遍，再对照下面的解析与评分点。' },
};

export function MathHtml({ html, className = '' }: { html: string; className?: string }) {
  return <div className={`math-rich ${className}`.trim()} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function ChoiceOptions({
  view,
  selected,
  onSelect,
  disabled = false,
  reveal = false,
}: {
  view: QuestionView;
  selected: number[];
  onSelect?: (index: number) => void;
  disabled?: boolean;
  reveal?: boolean;
}) {
  if (!view.optionsHtml) return null;
  const multi = view.type === 'multi';
  const correct = view.correctIndices ?? [];
  return (
    <fieldset className="choice-options" disabled={disabled}>
      <legend className="sr-only">{multi ? '多选题：选择所有符合题意的选项' : '单选题：选择一个符合题意的选项'}</legend>
      {view.optionsHtml.map((option, index) => {
        const isSelected = selected.includes(index);
        const isCorrect = reveal && correct.includes(index);
        const isWrong = reveal && isSelected && !correct.includes(index);
        const stateClass = [
          'choice-option',
          isSelected ? 'is-selected' : '',
          isCorrect ? 'is-correct' : '',
          isWrong ? 'is-wrong' : '',
        ]
          .filter(Boolean)
          .join(' ');
        return (
          <label key={`${view.id}-option-${index}`} className={stateClass}>
            <input
              className="choice-input"
              type={multi ? 'checkbox' : 'radio'}
              name={`choice-${view.id}`}
              value={index}
              checked={isSelected}
              disabled={disabled}
              onChange={() => onSelect?.(index)}
            />
            <span className="choice-letter" aria-hidden="true">
              {formatChoiceLetter(index)}
            </span>
            <span className="choice-text">
              <MathHtml html={option} />
            </span>
            <span className="choice-mark" aria-live="off">
              {isCorrect ? (isSelected ? '✓ 正确' : '✓ 应选') : isWrong ? '× 错选' : ''}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

export function FillAnswer({
  value,
  onChange,
  onSubmit,
  disabled = false,
  label = '填写答案',
  placeholder = '输入你的答案，按回车提交',
}: {
  value: string;
  onChange?: (value: string) => void;
  onSubmit?: () => void;
  disabled?: boolean;
  label?: string;
  placeholder?: string;
}) {
  return (
    <label className="fill-answer">
      <span className="sr-only">{label}</span>
      <input
        className="field-input"
        type="text"
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !disabled) onSubmit?.();
        }}
        disabled={disabled}
        placeholder={placeholder}
        autoComplete="off"
        spellCheck={false}
      />
    </label>
  );
}

export function SolutionBlock({
  view,
  showHint = false,
  result,
  awarded,
  children,
}: {
  view: QuestionView;
  showHint?: boolean;
  result?: ResultTone;
  awarded?: number;
  children?: ReactNode;
}) {
  const copy = result ? RESULT_COPY[result] : null;
  return (
    <section className="solution-block" aria-live="polite">
      {copy && (
        <div className={`solution-result solution-result--${result}`}>
          <span className="solution-result__label">
            <span aria-hidden="true">{result === 'correct' ? '✓' : result === 'incorrect' ? '×' : result === 'partial' ? '◐' : '§'}</span>{' '}
            {copy.label}
            {typeof awarded === 'number' && (
              <em className="solution-result__score">
                得分 {awarded} / {view.score}
              </em>
            )}
          </span>
          <span className="solution-result__note">{copy.note}</span>
        </div>
      )}

      {showHint && view.hintHtml && (
        <div className="hint-block">
          <span className="hint-block__label">提示</span>
          <MathHtml html={view.hintHtml} />
        </div>
      )}

      <div className="solution-answer">
        <span className="solution-label">答案</span>
        <MathHtml html={view.answerHtml} />
      </div>

      <div className="solution-body">
        <span className="solution-label">解析</span>
        <MathHtml html={view.solutionHtml} />
      </div>

      {view.commonMistakeHtml && (
        <div className="solution-warning">
          <span className="solution-label">易错提醒</span>
          <MathHtml html={view.commonMistakeHtml} />
        </div>
      )}

      {view.scoringPointsHtml && view.scoringPointsHtml.length > 0 && (
        <div className="solution-points">
          <span className="solution-label">评分点</span>
          <ol>
            {view.scoringPointsHtml.map((point, index) => (
              <li key={`${view.id}-point-${index}`}>
                <span className="point-score">+{point.score} 分</span>
                <MathHtml html={point.textHtml} />
              </li>
            ))}
          </ol>
        </div>
      )}

      {children}
    </section>
  );
}

export function ErrorCausePicker({
  value,
  onChange,
  disabled = false,
}: {
  value: string;
  onChange: (errorType: string) => void;
  disabled?: boolean;
}) {
  return (
    <div className="error-picker">
      <p className="error-picker__title">把这次失分归个因（可选，帮助错题本对症复习）</p>
      <div className="error-picker__options">
        {ERROR_TYPES.map((type) => (
          <button
            key={type.id}
            type="button"
            className={`error-chip${value === type.id ? ' is-selected' : ''}`}
            onClick={() => onChange(type.id)}
            disabled={disabled}
            title={type.description}
            aria-pressed={value === type.id}
          >
            {type.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ScorePointPicker({
  points,
  checked,
  onToggle,
  disabled = false,
}: {
  points: ScoringPointView[];
  checked: number[];
  onToggle: (index: number) => void;
  disabled?: boolean;
}) {
  return (
    <fieldset className="score-picker" disabled={disabled}>
      <legend className="score-picker__title">
        对照评分点，勾选你本次书面过程已经拿到的步骤
      </legend>
      <div className="score-picker__list">
        {points.map((point, index) => (
          <label key={`point-${index}`} className={`score-option${checked.includes(index) ? ' is-checked' : ''}`}>
            <input
              type="checkbox"
              checked={checked.includes(index)}
              disabled={disabled}
              onChange={() => onToggle(index)}
            />
            <span className="point-score">+{point.score} 分</span>
            <MathHtml html={point.textHtml} className="score-option__text" />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
