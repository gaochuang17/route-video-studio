import type { VehicleIcon } from '../../../types';
import {
  VEHICLE_ICON_OPTIONS,
  VehicleGlyph,
  getVehicleIconName,
} from '../../../graphics/VehicleMarker';
import settingsStyles from './settingsControls.module.css';
import styles from './VehicleIconField.module.css';

type VehicleIconFieldProps = {
  value: VehicleIcon;
  onChange: (value: VehicleIcon) => void;
};

export function VehicleIconField({ value, onChange }: VehicleIconFieldProps) {
  return (
    <div className={settingsStyles.field}>
      <span className={settingsStyles.fieldHeading}>移动图标</span>
      <div className={styles.grid} role="radiogroup" aria-label="移动图标">
        {VEHICLE_ICON_OPTIONS.map((option) => {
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
              <VehicleGlyph icon={option.id} className={styles.glyph} />
              <small>{option.name}</small>
            </button>
          );
        })}
      </div>
      <small className={settingsStyles.fieldHint}>
        当前选择：{getVehicleIconName(value)}；选择“无”时只显示路线。
      </small>
    </div>
  );
}
