import type { QuickPreset } from '../../../types';
import { getBasemapSourceName } from '../../../lib/basemaps';
import {
  QUICK_PRESET_OPTIONS,
  getAtmosphereName,
  getViewModeName,
} from '../../../lib/videoStyles';
import settingsStyles from './settingsControls.module.css';
import styles from './QuickPresetField.module.css';

type QuickPresetOption = (typeof QUICK_PRESET_OPTIONS)[number];

function createQuickPresetSummary(option: QuickPresetOption) {
  return [
    getBasemapSourceName(option.basemapSource),
    getAtmosphereName(option.atmosphere),
    getViewModeName(option.viewMode),
  ].join(' · ');
}

type QuickPresetFieldProps = {
  value: QuickPreset | null;
  compositionSummary: string;
  onChange: (value: QuickPreset) => void;
};

export function QuickPresetField({
  value,
  compositionSummary,
  onChange,
}: QuickPresetFieldProps) {
  return (
    <div className={settingsStyles.field}>
      <div className={styles.chips} role="radiogroup" aria-label="快速预设">
        {QUICK_PRESET_OPTIONS.map((option) => {
          const selected = value === option.id;
          const presetSummary = createQuickPresetSummary(option);

          return (
            <button
              key={option.id}
              type="button"
              className={`${styles.chip} ${selected ? styles.selected : ''}`}
              onClick={() => onChange(option.id)}
              role="radio"
              aria-checked={selected}
              aria-label={`${option.name}，${presetSummary}`}
              title={`${option.name}\n${presetSummary}`}
            >
              <span
                className={styles.dot}
                data-atmosphere={option.atmosphere}
                aria-hidden="true"
              />
              <span>{option.name}</span>
            </button>
          );
        })}
      </div>
      <small className={settingsStyles.fieldHint}>
        {value ? compositionSummary : `自定义组合 · ${compositionSummary}`}
      </small>
    </div>
  );
}
