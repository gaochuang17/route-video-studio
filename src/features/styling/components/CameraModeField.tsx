import type { CameraMode } from '../../../types';
import { CAMERA_MODE_OPTIONS } from '../../../lib/cameraModes';
import settingsStyles from './settingsControls.module.css';
import styleCard from './styleOptionCards.module.css';
import styles from './CameraModeField.module.css';

type CameraModeFieldProps = {
  value: CameraMode;
  onChange: (value: CameraMode) => void;
};

export function CameraModeField({ value, onChange }: CameraModeFieldProps) {
  return (
    <div className={settingsStyles.field}>
      <span className={settingsStyles.fieldHeading}>镜头模式</span>
      <div
        className={`${styleCard.grid} ${styleCard.grid3}`}
        role="radiogroup"
        aria-label="镜头模式"
      >
        {CAMERA_MODE_OPTIONS.map((option) => {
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
                {option.id === 'overview' ? (
                  <svg viewBox="0 0 64 28">
                    <rect
                      x="7"
                      y="5"
                      width="50"
                      height="18"
                      rx="3"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <path
                      d="M18 20 C28 12 40 17 46 9"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                ) : option.id === 'follow' ? (
                  <svg viewBox="0 0 64 28">
                    <rect
                      x="18"
                      y="6"
                      width="28"
                      height="16"
                      rx="3"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <path
                      d="M22 18 C29 14 37 17 42 10"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                ) : (
                  <svg viewBox="0 0 64 28">
                    <rect
                      x="16"
                      y="8"
                      width="22"
                      height="14"
                      rx="3"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <path
                      d="M45 7 L58 4 L58 26 L45 23 Z"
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
        控制相机跟随方式；切换后重新播放一次以获得完整镜头节奏。
      </small>
    </div>
  );
}
