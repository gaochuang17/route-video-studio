import type { RouteAppearance } from '../../../../types';
import {
  StyleColorField,
  StyleControlGrid,
  StyleSlider,
  StyleToggle,
} from '../controls/StyleControls';

type RouteEffectsPanelProps = {
  theme: RouteAppearance['effects'];
  onEffectsChange: (patch: Partial<RouteAppearance['effects']>) => void;
};

export function RouteEffectsPanel({
  theme,
  onEffectsChange,
}: RouteEffectsPanelProps) {
  return (
    <StyleControlGrid>
      <StyleToggle
        wide
        checked={theme.glowEnabled}
        onChange={(glowEnabled) => onEffectsChange({ glowEnabled })}
      >
        光晕
      </StyleToggle>

      <StyleColorField
        label="光晕色"
        value={theme.glowColor}
        disabled={!theme.glowEnabled}
        onChange={(glowColor) => onEffectsChange({ glowColor })}
      />

      <StyleSlider
        label="光晕宽"
        min={2}
        max={36}
        step={0.5}
        value={theme.glowWidth}
        disabled={!theme.glowEnabled}
        onChange={(glowWidth) => onEffectsChange({ glowWidth })}
      />

      <StyleSlider
        label="模糊"
        min={0}
        max={28}
        step={0.5}
        value={theme.glowBlur}
        disabled={!theme.glowEnabled}
        onChange={(glowBlur) => onEffectsChange({ glowBlur })}
      />

      <StyleSlider
        label="强度"
        min={0}
        max={100}
        value={Math.round(theme.glowOpacity * 100)}
        disabled={!theme.glowEnabled}
        onChange={(value) => onEffectsChange({ glowOpacity: value / 100 })}
      />

      <StyleToggle
        wide
        checked={theme.edgeEnabled}
        onChange={(edgeEnabled) => onEffectsChange({ edgeEnabled })}
      >
        描边
      </StyleToggle>

      <StyleColorField
        label="边色"
        value={theme.edgeColor}
        disabled={!theme.edgeEnabled}
        onChange={(edgeColor) => onEffectsChange({ edgeColor })}
      />

      <StyleSlider
        label="边宽"
        min={1}
        max={24}
        step={0.2}
        value={theme.edgeWidth}
        disabled={!theme.edgeEnabled}
        onChange={(edgeWidth) => onEffectsChange({ edgeWidth })}
      />

      <StyleSlider
        label="强度"
        min={0}
        max={100}
        value={Math.round(theme.edgeOpacity * 100)}
        disabled={!theme.edgeEnabled}
        onChange={(value) => onEffectsChange({ edgeOpacity: value / 100 })}
      />

      <StyleSlider
        wide
        label="车辆光感"
        min={0}
        max={100}
        value={Math.round(theme.vehicleGlow * 100)}
        onChange={(value) => onEffectsChange({ vehicleGlow: value / 100 })}
      />
    </StyleControlGrid>
  );
}
