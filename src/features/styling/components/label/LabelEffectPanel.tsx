import type {
  LabelAppearance,
  ResolvedLabelAppearance,
} from '../../../../types';
import {
  StyleColorField,
  StyleControlGrid,
  StyleSelect,
  StyleSlider,
  StyleToggle,
} from '../controls/StyleControls';

type ShadowMode = LabelAppearance['shadow']['mode'];

type LabelEffectPanelProps = {
  theme: ResolvedLabelAppearance;
  onShadowChange: (patch: Partial<LabelAppearance['shadow']>) => void;
  onStrokeChange: (patch: Partial<LabelAppearance['stroke']>) => void;
};

export function LabelEffectPanel({
  theme,
  onShadowChange,
  onStrokeChange,
}: LabelEffectPanelProps) {
  return (
    <StyleControlGrid>
      <StyleSelect<ShadowMode>
        wide
        label="阴影"
        value={theme.shadow.mode}
        options={[
          { value: 'none', label: '无' },
          { value: 'drop', label: '投影' },
          { value: 'glow', label: '外发光' },
        ]}
        onChange={(mode) => onShadowChange({ mode })}
      />

      <StyleSlider
        label="横向偏移"
        min={-12}
        max={12}
        value={theme.shadow.offsetX}
        onChange={(offsetX) => onShadowChange({ offsetX })}
      />

      <StyleSlider
        label="纵向偏移"
        min={-12}
        max={12}
        value={theme.shadow.offsetY}
        onChange={(offsetY) => onShadowChange({ offsetY })}
      />

      <StyleSlider
        label="模糊"
        min={0}
        max={30}
        value={theme.shadow.blur}
        onChange={(blur) => onShadowChange({ blur })}
      />

      <StyleSlider
        label="强度"
        min={0}
        max={100}
        value={Math.round(theme.shadow.opacity * 100)}
        onChange={(value) => onShadowChange({ opacity: value / 100 })}
      />

      <StyleColorField
        label="阴影色"
        value={theme.shadow.color}
        fallback="#09121c"
        onChange={(color) => onShadowChange({ color })}
      />

      <StyleToggle
        wide
        checked={theme.stroke.enabled}
        onChange={(enabled) => onStrokeChange({ enabled })}
      >
        文字描边
      </StyleToggle>

      <StyleSlider
        label="描边宽"
        min={0}
        max={4}
        step={0.1}
        value={theme.stroke.width}
        onChange={(width) => onStrokeChange({ width })}
      />

      <StyleColorField
        label="描边色"
        value={theme.stroke.color}
        fallback="#0a121c"
        onChange={(color) => onStrokeChange({ color })}
      />

      <StyleSlider
        label="描边不透明"
        min={0}
        max={100}
        value={Math.round(theme.stroke.opacity * 100)}
        onChange={(value) => onStrokeChange({ opacity: value / 100 })}
      />
    </StyleControlGrid>
  );
}
