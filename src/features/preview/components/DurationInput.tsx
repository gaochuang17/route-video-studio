import { useEffect, useState } from 'react';
import styles from './DurationInput.module.css';

type DurationInputProps = {
  value: number;
  onChange: (value: number) => void;
  minimum?: number;
  maximum?: number;
  step?: number;
  disabled?: boolean;
  ariaLabel?: string;
};

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

function normalizeStep(value: number, step: number) {
  const precision = Math.max(0, (String(step).split('.')[1] ?? '').length);
  return Number(value.toFixed(precision));
}

export function DurationInput({
  value,
  onChange,
  minimum = 0.1,
  maximum = 30,
  step = 0.1,
  disabled = false,
  ariaLabel = '时长',
}: DurationInputProps) {
  const [draft, setDraft] = useState(value.toFixed(1));
  const [committedValue, setCommittedValue] = useState(value);

  useEffect(() => {
    if (value !== committedValue) {
      setDraft(value.toFixed(1));
      setCommittedValue(value);
    }
  }, [committedValue, value]);

  const commit = (rawValue: string) => {
    const parsed = Number(rawValue);

    if (!Number.isFinite(parsed)) {
      setDraft(value.toFixed(1));
      return;
    }

    const nextValue = normalizeStep(clamp(parsed, minimum, maximum), step);
    setDraft(nextValue.toFixed(1));
    setCommittedValue(nextValue);
    onChange(nextValue);
  };

  const changeBy = (direction: 1 | -1) => {
    const nextValue = normalizeStep(
      clamp(value + direction * step, minimum, maximum),
      step,
    );
    setDraft(nextValue.toFixed(1));
    setCommittedValue(nextValue);
    onChange(nextValue);
  };

  return (
    <div className={`${styles.inputGroup}${disabled ? ` ${styles.disabled}` : ''}`}>
      <button
        type="button"
        onClick={() => changeBy(-1)}
        disabled={disabled}
        aria-label="减少时长"
      >
        −
      </button>
      <input
        type="text"
        inputMode="decimal"
        value={draft}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={(event) => commit(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            commit(event.currentTarget.value);
          }

          if (event.key === 'ArrowUp') {
            event.preventDefault();
            changeBy(1);
          }

          if (event.key === 'ArrowDown') {
            event.preventDefault();
            changeBy(-1);
          }
        }}
      />
      <span className={styles.unit}>s</span>
      <button
        type="button"
        onClick={() => changeBy(1)}
        disabled={disabled}
        aria-label="增加时长"
      >
        +
      </button>
    </div>
  );
}
