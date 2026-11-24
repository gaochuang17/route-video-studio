import type { ViewMode } from '../../../types';
import { VIEW_MODE_OPTIONS } from '../../../lib/videoStyles';
import settingsStyles from './settingsControls.module.css';
import styleCard from './styleOptionCards.module.css';
import styles from './ViewModeField.module.css';

type ViewModeFieldProps = {
  value: ViewMode;
  onChange: (value: ViewMode) => void;
};

export function ViewModeField({ value, onChange }: ViewModeFieldProps) {
  return (
    <div className={settingsStyles.field}>
      <span className={settingsStyles.fieldHeading}>视角模式</span>
      <div
        className={`${styleCard.grid} ${styleCard.grid3}`}
        role="radiogroup"
        aria-label="视角模式"
      >
        {VIEW_MODE_OPTIONS.map((option) => {
          const selected = value === option.id;

          return (
            <button
              key={option.id}
              type="button"
              className={`${styleCard.card} ${selected ? styleCard.selected : ''}`}
              onClick={() => onChange(option.id)}
              role="radio"
              aria-checked={selected}
              title={option.description}
            >
              <span className={styles.swatch} aria-hidden="true">
                {option.id === 'flat' ? (
                  <svg viewBox="0 0 64 28">
                    <rect
                      x="8"
                      y="9"
                      width="48"
                      height="14"
                      rx="2"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  </svg>
                ) : option.id === 'overhead' ? (
                  <svg viewBox="0 0 64 28">
                    <path
                      d="M18 7 H46 L56 23 H8 Z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  <svg viewBox="0 0 64 28">
                    <line
                      x1="4"
                      y1="5"
                      x2="60"
                      y2="5"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      opacity="0.5"
                    />
                    <path
                      d="M24 10 H40 L56 26 H8 Z"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </span>
              <strong>{option.name}</strong>
            </button>
          );
        })}
      </div>
      <small className={settingsStyles.fieldHint}>
        3D 档位使用 AWS 高程数据；平面模式关闭地形渲染。
      </small>
    </div>
  );
}
