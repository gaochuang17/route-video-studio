import type {
  AspectRatio,
  ResolutionTier,
} from '../../../types';
import {
  ASPECT_RATIO_OPTIONS,
  RESOLUTION_TIER_OPTIONS,
  formatOutputSize,
  getAspectRatioOption,
} from '../../../lib/outputFormats';
import styles from './settingsControls.module.css';
import outputStyles from './OutputSettingsField.module.css';

type OutputFormatFieldProps = {
  aspectRatio: AspectRatio;
  resolutionTier: ResolutionTier;
  onAspectRatioChange: (value: AspectRatio) => void;
  onResolutionTierChange: (value: ResolutionTier) => void;
};

export function OutputFormatField({
  aspectRatio,
  resolutionTier,
  onAspectRatioChange,
  onResolutionTierChange,
}: OutputFormatFieldProps) {
  const activeAspect = getAspectRatioOption(aspectRatio);
  const cx = (...classes: Array<string | false | undefined>) =>
    classes.filter(Boolean).join(' ');

  return (
    <>
      <div className={styles.field}>
        <span className={styles.fieldHeading}>画面比例</span>
        <div
          className={outputStyles.segmented}
          role="radiogroup"
          aria-label="画面比例"
        >
          {ASPECT_RATIO_OPTIONS.map((option) => {
            const selected = aspectRatio === option.id;

            return (
              <button
                key={option.id}
                type="button"
                className={cx(
                  outputStyles.segmentedOption,
                  selected && outputStyles.selected,
                )}
                onClick={() => onAspectRatioChange(option.id)}
                role="radio"
                aria-checked={selected}
                title={`${option.description} · ${option.name}`}
              >
                {option.name}
              </button>
            );
          })}
        </div>
        <small className={styles.fieldHint}>
          当前：{activeAspect.description}
        </small>
      </div>

      <div className={styles.field}>
        <span className={styles.fieldHeading}>分辨率</span>
        <div
          className={`${outputStyles.segmented} ${outputStyles.segmentedCompact}`}
          role="radiogroup"
          aria-label="分辨率"
        >
          {RESOLUTION_TIER_OPTIONS.map((option) => {
            const selected = resolutionTier === option.id;

            return (
              <button
                key={option.id}
                type="button"
                className={cx(
                  outputStyles.segmentedOption,
                  selected && outputStyles.selected,
                )}
                onClick={() => onResolutionTierChange(option.id)}
                role="radio"
                aria-checked={selected}
                title={`${option.description} · ${formatOutputSize(aspectRatio, option.id)}`}
              >
                {option.name}
              </button>
            );
          })}
        </div>
        <small className={styles.fieldHint}>
          当前输出：{formatOutputSize(aspectRatio, resolutionTier)}
          {resolutionTier === '4k' ? ' · 性能消耗较高' : ''}
        </small>
      </div>
    </>
  );
}

type OutputDurationFieldProps = {
  durationSeconds: number;
  durationLocked: boolean;
  onDurationChange: (value: number) => void;
};

export function OutputDurationField({
  durationSeconds,
  durationLocked,
  onDurationChange,
}: OutputDurationFieldProps) {
  return (
    <label className={styles.field}>
      <span className={outputStyles.durationHeading}>
        <span>视频时长</span>
        <strong>
          {durationLocked ? '分段推导' : `${durationSeconds.toFixed(1)}s`}
        </strong>
      </span>
      <input
        type="range"
        min={3}
        max={60}
        step={0.5}
        value={durationSeconds}
        disabled={durationLocked}
        onChange={(event) => onDurationChange(Number(event.target.value))}
        aria-label="视频时长"
      />
      <div className={outputStyles.durationPresets}>
        {[6, 10, 15, 30].map((preset) => (
          <button
            key={preset}
            type="button"
            className={
              durationSeconds === preset ? outputStyles.active : undefined
            }
            onClick={() => onDurationChange(preset)}
            disabled={durationLocked}
          >
            {preset}s
          </button>
        ))}
      </div>
      {durationLocked ? (
        <small className={styles.fieldHint}>
          手动分段模式下，实际播放时长由分段推导，最低 8s。
        </small>
      ) : null}
    </label>
  );
}
