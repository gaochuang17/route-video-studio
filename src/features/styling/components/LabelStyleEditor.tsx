import { useState } from 'react';
import { DEFAULT_LABEL_STYLE, StopLabelBody } from '../../../graphics/StopLabel';
import { resolveLabelTheme } from '../../../lib/labelThemes';
import type { LabelAppearance } from '../../../types';
import { StyleEditorTabs } from './controls/StyleControls';
import { StyleResetButton } from './controls/StyleControls';
import styles from './LabelStyleEditor.module.css';
import { LabelBadgePanel } from './label/LabelBadgePanel';
import { LabelEffectPanel } from './label/LabelEffectPanel';
import { LabelPlatePanel } from './label/LabelPlatePanel';
import { LabelTextPanel } from './label/LabelTextPanel';

type LabelEditorTab = 'text' | 'plate' | 'effect' | 'badge';

type LabelStyleEditorProps = {
  appearance: Partial<LabelAppearance>;
  onAppearanceChange: (appearance: Partial<LabelAppearance>) => void;
};

export function LabelStyleEditor({
  appearance,
  onAppearanceChange,
}: LabelStyleEditorProps) {
  const [tab, setTab] = useState<LabelEditorTab>('text');
  const theme = resolveLabelTheme(DEFAULT_LABEL_STYLE, appearance);
  const isCustom = Object.keys(appearance).length > 0;

  const update = (patch: Partial<LabelAppearance>) => {
    onAppearanceChange({ ...appearance, ...patch });
  };
  const updateStroke = (patch: Partial<LabelAppearance['stroke']>) => {
    update({ stroke: { ...theme.stroke, ...patch } });
  };
  const updateShadow = (patch: Partial<LabelAppearance['shadow']>) => {
    update({ shadow: { ...theme.shadow, ...patch } });
  };
  const updatePlate = (patch: Partial<LabelAppearance['plate']>) => {
    update({ plate: { ...theme.plate, ...patch } });
  };
  const updateTail = (patch: Partial<LabelAppearance['tail']>) => {
    update({ tail: { ...theme.tail, ...patch } });
  };
  const updateBadge = (patch: Partial<LabelAppearance['badge']>) => {
    update({ badge: { ...theme.badge, ...patch } });
  };

  const tabs: Array<{ id: LabelEditorTab; name: string }> = [
    { id: 'text', name: '文字' },
    { id: 'plate', name: '底牌' },
    { id: 'effect', name: '效果' },
    { id: 'badge', name: '序号' },
  ];

  return (
    <div className={styles.editor}>
      <div className={styles.preview} aria-hidden="true">
        <div className={styles.previewLabel}>
          <StopLabelBody
            style={DEFAULT_LABEL_STYLE}
            appearance={appearance}
            name="喀什"
            number={1}
            placement="right"
            scaleFactor={0.48}
          />
        </div>
      </div>

      <div className={styles.toolbar}>
        <StyleEditorTabs
          activeTab={tab}
          tabs={tabs}
          ariaLabel="标签设置"
          onTabChange={setTab}
          tabsClassName={styles.tabs}
          activeClassName={styles.active}
        />

        <StyleResetButton
          disabled={!isCustom}
          onClick={() => onAppearanceChange({})}
        />
      </div>

      {tab === 'text' ? (
        <LabelTextPanel theme={theme} onLabelChange={update} />
      ) : null}

      {tab === 'plate' ? (
        <LabelPlatePanel
          theme={theme}
          onPlateChange={updatePlate}
          onTailChange={updateTail}
        />
      ) : null}

      {tab === 'effect' ? (
        <LabelEffectPanel
          theme={theme}
          onShadowChange={updateShadow}
          onStrokeChange={updateStroke}
        />
      ) : null}

      {tab === 'badge' ? (
        <LabelBadgePanel theme={theme} onBadgeChange={updateBadge} />
      ) : null}
    </div>
  );
}
