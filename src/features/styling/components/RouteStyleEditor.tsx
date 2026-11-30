import { useState } from 'react';
import { resolveRouteAppearance } from '../../../lib/routeAppearance';
import type { RouteAppearanceOverride } from '../../../types';
import { StyleEditorTabs } from './controls/StyleControls';
import { StyleResetButton } from './controls/StyleControls';
import styles from './RouteStyleEditor.module.css';
import { PlannedRoutePanel } from './route/PlannedRoutePanel';
import { RouteEffectsPanel } from './route/RouteEffectsPanel';
import { RouteEditorPreview } from './route/RouteEditorPreview';
import { TraveledRoutePanel } from './route/TraveledRoutePanel';

type RouteEditorTab = 'planned' | 'traveled' | 'effects';

type RouteStyleEditorProps = {
  appearance: RouteAppearanceOverride;
  onAppearanceChange: (appearance: RouteAppearanceOverride) => void;
};

/** 路线没有预设入口；精修器只在经典导航默认值上写覆盖值。 */
export function RouteStyleEditor({
  appearance,
  onAppearanceChange,
}: RouteStyleEditorProps) {
  const [tab, setTab] = useState<RouteEditorTab>('planned');
  const theme = resolveRouteAppearance(appearance);
  const isCustom = Object.keys(appearance).length > 0;

  const updatePlanned = (patch: Partial<RouteAppearanceOverride['planned']>) => {
    onAppearanceChange({
      ...appearance,
      planned: { ...theme.planned, ...patch },
    });
  };
  const updateTraveled = (
    patch: Partial<RouteAppearanceOverride['traveled']>,
  ) => {
    onAppearanceChange({
      ...appearance,
      traveled: { ...theme.traveled, ...patch },
    });
  };
  const updateEffects = (patch: Partial<RouteAppearanceOverride['effects']>) => {
    onAppearanceChange({
      ...appearance,
      effects: { ...theme.effects, ...patch },
    });
  };

  const tabs: Array<{ id: RouteEditorTab; name: string }> = [
    { id: 'planned', name: '计划路' },
    { id: 'traveled', name: '已行驶' },
    { id: 'effects', name: '效果' },
  ];

  return (
    <div className={styles.editor}>
      <RouteEditorPreview theme={theme} />

      <div className={styles.toolbar}>
        <StyleEditorTabs
          activeTab={tab}
          tabs={tabs}
          ariaLabel="路线设置"
          onTabChange={setTab}
          tabsClassName={styles.tabs}
          activeClassName={styles.active}
        />

        <StyleResetButton
          disabled={!isCustom}
          onClick={() => onAppearanceChange({})}
        />
      </div>

      {tab === 'planned' ? (
        <PlannedRoutePanel theme={theme.planned} onPlannedChange={updatePlanned} />
      ) : null}

      {tab === 'traveled' ? (
        <TraveledRoutePanel
          theme={theme.traveled}
          onTraveledChange={updateTraveled}
        />
      ) : null}

      {tab === 'effects' ? (
        <RouteEffectsPanel theme={theme.effects} onEffectsChange={updateEffects} />
      ) : null}
    </div>
  );
}
