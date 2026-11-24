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

type LabelPlatePanelProps = {
  theme: ResolvedLabelAppearance;
  onPlateChange: (patch: Partial<LabelAppearance['plate']>) => void;
  onTailChange: (patch: Partial<LabelAppearance['tail']>) => void;
};

export function LabelPlatePanel({
  theme,
  onPlateChange,
  onTailChange,
}: LabelPlatePanelProps) {
  return (
    <StyleControlGrid>
      <StyleToggle
        wide
        checked={theme.plate.enabled}
        onChange={(enabled) => onPlateChange({ enabled })}
      >
        显示底牌
      </StyleToggle>

      <StyleColorField
        label="底色"
        value={theme.plate.fill}
        onChange={(fill) => onPlateChange({ fill })}
      />

      <StyleSlider
        label="不透明"
        min={0}
        max={100}
        value={Math.round(theme.plate.opacity * 100)}
        onChange={(value) => onPlateChange({ opacity: value / 100 })}
      />

      <StyleSlider
        label="圆角"
        min={0}
        max={30}
        value={theme.plate.radius}
        onChange={(radius) => onPlateChange({ radius })}
      />

      <StyleSlider
        label="横向内距"
        min={2}
        max={30}
        value={theme.plate.paddingX}
        onChange={(paddingX) => onPlateChange({ paddingX })}
      />

      <StyleSlider
        label="纵向内距"
        min={1}
        max={20}
        value={theme.plate.paddingY}
        onChange={(paddingY) => onPlateChange({ paddingY })}
      />

      <StyleSlider
        label="边框宽"
        min={0}
        max={5}
        step={0.5}
        value={theme.plate.borderWidth}
        onChange={(borderWidth) => onPlateChange({ borderWidth })}
      />

      <StyleColorField
        label="边框色"
        value={theme.plate.borderColor}
        fallback="#ffffff"
        onChange={(borderColor) => onPlateChange({ borderColor })}
      />

      <StyleSlider
        label="背景模糊"
        min={0}
        max={16}
        value={theme.plate.blur}
        onChange={(blur) => onPlateChange({ blur })}
      />

      <StyleToggle
        wide
        checked={theme.tail.enabled}
        onChange={(enabled) => onTailChange({ enabled })}
      >
        显示尾巴
      </StyleToggle>

      <StyleSlider
        label="尾巴长度"
        min={0}
        max={30}
        value={theme.tail.length}
        onChange={(length) => onTailChange({ length })}
      />

      <StyleSlider
        label="尾巴宽度"
        min={2}
        max={18}
        value={theme.tail.thickness}
        onChange={(thickness) => onTailChange({ thickness })}
      />

      <StyleColorField
        label="尾巴颜色"
        value={theme.tail.color}
        fallback="#000000"
        onChange={(color) => onTailChange({ color })}
      />

      <StyleSlider
        label="尾巴不透明"
        min={0}
        max={100}
        value={Math.round(theme.tail.opacity * 100)}
        onChange={(value) => onTailChange({ opacity: value / 100 })}
      />
    </StyleControlGrid>
  );
}
