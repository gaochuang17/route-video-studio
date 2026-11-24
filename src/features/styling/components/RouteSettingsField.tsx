import type { RouteAppearanceOverride } from '../../../types';
import { RouteStyleEditor } from './RouteStyleEditor';
import settingsStyles from './settingsControls.module.css';

type RouteSettingsFieldProps = {
  appearance: RouteAppearanceOverride;
  onAppearanceChange: (appearance: RouteAppearanceOverride) => void;
};

export function RouteSettingsField({
  appearance,
  onAppearanceChange,
}: RouteSettingsFieldProps) {
  const isCustom = Object.keys(appearance).length > 0;

  return (
    <div className={settingsStyles.field}>
      <span className={settingsStyles.fieldHeading}>路线设置</span>
      <small className={settingsStyles.fieldHint}>
        当前：经典导航默认值
        {isCustom ? ' · 已自定义' : ''}
      </small>
      <RouteStyleEditor
        appearance={appearance}
        onAppearanceChange={onAppearanceChange}
      />
    </div>
  );
}
