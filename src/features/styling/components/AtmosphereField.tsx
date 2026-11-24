import type { Atmosphere } from '../../../types';
import { ATMOSPHERE_OPTIONS } from '../../../lib/videoStyles';
import settingsStyles from './settingsControls.module.css';
import styleCard from './styleOptionCards.module.css';
import styles from './AtmosphereField.module.css';

type AtmosphereFieldProps = {
  value: Atmosphere;
  onChange: (value: Atmosphere) => void;
};

export function AtmosphereField({ value, onChange }: AtmosphereFieldProps) {
  return (
    <div className={settingsStyles.field}>
      <span className={settingsStyles.fieldHeading}>氛围滤镜</span>
      <div className={styleCard.grid} role="radiogroup" aria-label="氛围滤镜">
        {ATMOSPHERE_OPTIONS.map((option) => {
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
              <span className={styles.swatch} data-atmosphere={option.id} />
              <strong>{option.name}</strong>
            </button>
          );
        })}
      </div>
      <small className={settingsStyles.fieldHint}>
        只影响调色、云层和文字可读性，不改变路线。
      </small>
    </div>
  );
}
