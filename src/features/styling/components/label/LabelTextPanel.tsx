import { LABEL_FONT_OPTIONS } from '../../../../lib/labelThemes';
import type { LabelAppearance, ResolvedLabelAppearance } from '../../../../types';
import {
  StyleColorField,
  StyleControlGrid,
  StyleSelect,
  StyleSlider,
} from '../controls/StyleControls';

type LabelTextPanelProps = {
  theme: ResolvedLabelAppearance;
  onLabelChange: (patch: Partial<LabelAppearance>) => void;
};

export function LabelTextPanel({ theme, onLabelChange }: LabelTextPanelProps) {
  return (
    <StyleControlGrid>
      <StyleSelect
        wide
        label="字体"
        value={theme.fontFamily}
        options={LABEL_FONT_OPTIONS.map((option) => ({
          value: option.stack,
          label: option.name,
        }))}
        onChange={(fontFamily) => onLabelChange({ fontFamily })}
      />

      <StyleSelect<number>
        label="字重"
        value={theme.fontWeight}
        options={[300, 400, 500, 600, 700, 800].map((weight) => ({
          value: weight,
          label: String(weight),
        }))}
        onChange={(fontWeight) => onLabelChange({ fontWeight })}
      />

      <StyleSlider
        label="字号"
        min={12}
        max={42}
        step={1}
        value={theme.fontSize}
        onChange={(fontSize) => onLabelChange({ fontSize })}
      />

      <StyleSlider
        label="字距"
        min={-10}
        max={80}
        step={1}
        value={Math.round(theme.letterSpacing * 1000)}
        onChange={(value) =>
          onLabelChange({ letterSpacing: value / 1000 })
        }
      />

      <StyleColorField
        label="文字色"
        value={theme.fill}
        onChange={(fill) => onLabelChange({ fill })}
      />

      <StyleSlider
        label="不透明"
        min={20}
        max={100}
        value={Math.round(theme.fillOpacity * 100)}
        onChange={(value) => onLabelChange({ fillOpacity: value / 100 })}
      />
    </StyleControlGrid>
  );
}
