import type {
  LabelAppearance,
  ResolvedLabelAppearance,
} from '../../../../types';
import {
  StyleColorField,
  StyleControlGrid,
  StyleSlider,
  StyleToggle,
} from '../controls/StyleControls';

type LabelBadgePanelProps = {
  theme: ResolvedLabelAppearance;
  onBadgeChange: (patch: Partial<LabelAppearance['badge']>) => void;
};

export function LabelBadgePanel({
  theme,
  onBadgeChange,
}: LabelBadgePanelProps) {
  return (
    <StyleControlGrid>
      <StyleToggle
        wide
        checked={theme.badge.enabled}
        onChange={(enabled) => onBadgeChange({ enabled })}
      >
        显示序号
      </StyleToggle>

      <StyleColorField
        label="底色"
        value={theme.badge.fill}
        onChange={(fill) => onBadgeChange({ fill })}
      />

      <StyleColorField
        label="文字色"
        value={theme.badge.text}
        fallback="#141c18"
        onChange={(text) => onBadgeChange({ text })}
      />

      <StyleSlider
        label="大小"
        min={20}
        max={44}
        value={theme.badge.size}
        onChange={(size) => onBadgeChange({ size })}
      />

      <StyleSlider
        label="圆角"
        min={0}
        max={20}
        value={theme.badge.radius}
        onChange={(radius) => onBadgeChange({ radius })}
      />

      <StyleColorField
        label="边框色"
        value={theme.badge.border}
        fallback="rgba(255, 255, 255, 0.5)"
        onChange={(border) => onBadgeChange({ border })}
      />

      <StyleSlider
        label="边距"
        min={0}
        max={20}
        value={theme.badge.gap}
        onChange={(gap) => onBadgeChange({ gap })}
      />
    </StyleControlGrid>
  );
}
