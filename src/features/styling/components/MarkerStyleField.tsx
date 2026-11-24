import type { MarkerStyle } from '../../../types';
import {
  MARKER_STYLE_OPTIONS,
  StopMarkerShape,
  getMarkerStyleName,
} from '../../../graphics/StopMarker';
import settingsStyles from './settingsControls.module.css';
import styles from './MarkerStyleField.module.css';

type MarkerStyleFieldProps = {
  value: MarkerStyle;
  onChange: (value: MarkerStyle) => void;
};

export function MarkerStyleField({ value, onChange }: MarkerStyleFieldProps) {
  return (
    <div className={settingsStyles.field}>
      <span className={settingsStyles.fieldHeading}>站点标记</span>
      <div
        className={styles.grid}
        role="radiogroup"
        aria-label="站点标记样式"
      >
        {MARKER_STYLE_OPTIONS.map((option) => {
          const selected = value === option.id;

          return (
            <button
              key={option.id}
              type="button"
              className={`${styles.option} ${selected ? styles.selected : ''}`}
              onClick={() => onChange(option.id)}
              role="radio"
              aria-checked={selected}
              title={option.name}
            >
              <StopMarkerShape style={option.id} number={1} size={22} />
              <small>{option.name}</small>
            </button>
          );
        })}
      </div>
      <small className={settingsStyles.fieldHint}>
        当前全局样式：{getMarkerStyleName(value)}
      </small>
    </div>
  );
}
