import type {
  RouteAppearanceOverride,
  RouteShapeMode,
  RouteSimplificationStrength,
} from '../../../types';
import { RouteStyleEditor } from './RouteStyleEditor';
import { RouteShapeField } from './RouteShapeField';
import settingsStyles from './settingsControls.module.css';

type RouteSettingsFieldProps = {
  appearance: RouteAppearanceOverride;
  onAppearanceChange: (appearance: RouteAppearanceOverride) => void;
  routeShapeMode: RouteShapeMode;
  routeSimplificationStrength: RouteSimplificationStrength;
  onRouteShapeModeChange: (value: RouteShapeMode) => void;
  onRouteSimplificationStrengthChange: (
    value: RouteSimplificationStrength,
  ) => void;
};

export function RouteSettingsField({
  appearance,
  onAppearanceChange,
  routeShapeMode,
  routeSimplificationStrength,
  onRouteShapeModeChange,
  onRouteSimplificationStrengthChange,
}: RouteSettingsFieldProps) {
  const isCustom = Object.keys(appearance).length > 0;

  return (
    <div className={settingsStyles.field}>
      <RouteShapeField
        routeShapeMode={routeShapeMode}
        simplificationStrength={routeSimplificationStrength}
        onRouteShapeModeChange={onRouteShapeModeChange}
        onSimplificationStrengthChange={onRouteSimplificationStrengthChange}
      />
      <RouteStyleEditor
        appearance={appearance}
        onAppearanceChange={onAppearanceChange}
      />
      <small className={settingsStyles.fieldHint}>
        当前：经典导航默认值
        {isCustom ? ' · 已自定义' : ''}
      </small>
    </div>
  );
}
