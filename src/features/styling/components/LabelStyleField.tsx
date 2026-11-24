import type { LabelAppearance } from '../../../types';
import { getFontName } from '../../../lib/labelThemes';
import { LabelStyleEditor } from './LabelStyleEditor';
import settingsStyles from './settingsControls.module.css';

type LabelStyleFieldProps = {
  appearance: Partial<LabelAppearance>;
  onAppearanceChange: (appearance: Partial<LabelAppearance>) => void;
};

export function LabelStyleField({
  appearance,
  onAppearanceChange,
}: LabelStyleFieldProps) {
  const customFontName = appearance.fontFamily
    ? getFontName(appearance.fontFamily)
    : '';

  return (
    <div className={settingsStyles.field}>
      <span className={settingsStyles.fieldHeading}>标签样式</span>
      <small className={settingsStyles.fieldHint}>
        {customFontName ? `当前字体：${customFontName}` : '当前字体：默认'}
      </small>
      <LabelStyleEditor
        appearance={appearance}
        onAppearanceChange={onAppearanceChange}
      />
    </div>
  );
}
