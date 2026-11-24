import type { QuickPreset } from '../../../types';
import { getBasemapSourceName } from '../../../lib/basemaps';
import { DEFAULT_ROUTE_APPEARANCE } from '../../../lib/routeAppearance';
import {
  QUICK_PRESET_OPTIONS,
  getAtmosphereName,
  getViewModeName,
} from '../../../lib/videoStyles';
import settingsStyles from './settingsControls.module.css';
import styleCard from './styleOptionCards.module.css';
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
  onChange: (value: QuickPreset) => void;
};

export function QuickPresetField({
  value,
  onChange,
}: QuickPresetFieldProps) {
  const activeQuickPreset = QUICK_PRESET_OPTIONS.find(
    (option) => option.id === value,
  );

  return (
    <div className={settingsStyles.field}>
      <span className={settingsStyles.fieldHeading}>快速预设</span>
      <div className={styleCard.grid} role="radiogroup" aria-label="快速预设">
        {QUICK_PRESET_OPTIONS.map((option) => {
          const selected = value === option.id;
          const presetSummary = createQuickPresetSummary(option);

          return (
            <button
              key={option.id}
              type="button"
              className={`${styleCard.card} ${selected ? styleCard.selected : ''}`}
              onClick={() => onChange(option.id)}
              role="radio"
              aria-checked={selected}
              aria-label={`${option.name}，${presetSummary}`}
              title={`${option.name}\n${presetSummary}`}
            >
              <span className={styles.map} data-atmosphere={option.atmosphere} />
              <span className={styles.route} aria-hidden="true">
                <span
                  style={{
                    background: DEFAULT_ROUTE_APPEARANCE.traveled.color,
                  }}
                />
              </span>
              <strong>{option.name}</strong>
            </button>
          );
        })}
      </div>
      <small className={settingsStyles.fieldHint}>
        {activeQuickPreset ? (
          <>
            当前匹配：{activeQuickPreset.name} ·{' '}
            {createQuickPresetSummary(activeQuickPreset)}
          </>
        ) : (
          <>当前：自定义；底图、氛围、视角、路线和标签可独立调整。</>
        )}
      </small>
    </div>
  );
}
