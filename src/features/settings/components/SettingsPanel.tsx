import { useState } from 'react';
import { Download, ListOrdered, Map, Palette } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import styles from './SettingsPanel.module.css';
import { PanelSection } from '../../../ui/PanelSection';
import { Button } from '../../../ui/Button';
import type {
  LabelPlacement,
  MarkerStyle,
  Place,
} from '../../../types';
import { useProjectSettings } from '../ProjectSettingsProvider';
import { getActiveQuickPreset } from '../../../lib/videoStyles';
import { BasemapField } from '../../styling/components/BasemapField';
import { AtmosphereField } from '../../styling/components/AtmosphereField';
import { CameraModeField } from '../../styling/components/CameraModeField';
import { MarkerStyleField } from '../../styling/components/MarkerStyleField';
import { LabelStyleField } from '../../styling/components/LabelStyleField';
import { OutputSettingsField } from '../../styling/components/OutputSettingsField';
import { QuickPresetField } from '../../styling/components/QuickPresetField';
import { RouteSettingsField } from '../../styling/components/RouteSettingsField';
import { VehicleIconField } from '../../styling/components/VehicleIconField';
import { ViewModeField } from '../../styling/components/ViewModeField';
import { PreviewOptionsField } from '../../preview/components/PreviewOptionsField';
import { PlaceSearch } from '../../itinerary/components/PlaceSearch';
import { PlaceList } from '../../itinerary/components/PlaceList';

type SettingsGroupId = 'itinerary' | 'scene' | 'style' | 'output';

const SETTINGS_GROUPS: {
  id: SettingsGroupId;
  label: string;
  icon: LucideIcon;
}[] = [
  { id: 'itinerary', label: '行程', icon: ListOrdered },
  { id: 'scene', label: '场景', icon: Map },
  { id: 'style', label: '风格', icon: Palette },
  { id: 'output', label: '输出', icon: Download },
];

type SettingsPanelProps = {
  places: Place[];
  onAddPlace: (place: Place) => void;
  onRemovePlace: (id: string) => void;
  onMovePlace: (id: string, direction: -1 | 1) => void;
  onLabelPlacementChange: (
    id: string,
    value: LabelPlacement | undefined,
  ) => void;
  onPlaceMarkerStyleChange: (
    id: string,
    value: MarkerStyle | undefined,
  ) => void;
  onPauseChange: (id: string, seconds: number) => void;
  onOpenExport: () => void;
};

export function SettingsPanel({
  places,
  onAddPlace,
  onRemovePlace,
  onMovePlace,
  onLabelPlacementChange,
  onPlaceMarkerStyleChange,
  onPauseChange,
  onOpenExport,
}: SettingsPanelProps) {
  const [activeGroupId, setActiveGroupId] = useState<SettingsGroupId>('itinerary');
  const { output, map, visual, preview, timeline, actions } = useProjectSettings();
  const isLabelAppearanceCustom = Object.keys(visual.labelAppearance).length > 0;
  const isRouteAppearanceCustom = Object.keys(visual.routeAppearance).length > 0;
  const quickPreset =
    isLabelAppearanceCustom || isRouteAppearanceCustom
      ? null
      : getActiveQuickPreset(
          map.basemapSource,
          map.atmosphere,
          map.viewMode,
        );

  return (
    <aside className={styles.panel}>
      <nav className={styles.rail} aria-label="设置分组">
        {SETTINGS_GROUPS.map((group) => {
          const Icon = group.icon;
          const isActive = activeGroupId === group.id;
          return (
            <button
              key={group.id}
              type="button"
              className={
                isActive ? `${styles.railButton} ${styles.railButtonActive}` : styles.railButton
              }
              aria-current={isActive ? 'page' : undefined}
              title={group.label}
              onClick={() => setActiveGroupId(group.id)}
            >
              <Icon size={17} />
              <span>{group.label}</span>
            </button>
          );
        })}
      </nav>

      <div className={styles.scrollArea}>
        {activeGroupId === 'itinerary' ? (
          <PanelSection title="行程" meta={`${places.length} 个地点`}>
            <PlaceSearch onAddPlace={onAddPlace} />
            {places.length === 0 ? (
              <p className={styles.emptyHint}>
                先添加两个地点，系统会自动生成导航路线。
              </p>
            ) : (
              <PlaceList
                places={places}
                onLabelPlacementChange={onLabelPlacementChange}
                onMarkerStyleChange={onPlaceMarkerStyleChange}
                onPauseChange={onPauseChange}
                onMovePlace={onMovePlace}
                onRemovePlace={onRemovePlace}
              />
            )}
          </PanelSection>
        ) : null}

        {activeGroupId === 'scene' ? (
          <PanelSection title="地图与场景">
            <QuickPresetField value={quickPreset} onChange={actions.changeQuickPreset} />

            <BasemapField
              apiKeys={map.apiKeys}
              basemapSource={map.basemapSource}
              onApiKeyChange={actions.changeApiKey}
              onBasemapSourceChange={(value) => {
                actions.updateMapSettings({ basemapSource: value });
              }}
              onShowBasemapLabelsChange={(value) => {
                actions.updateMapSettings({ showBasemapLabels: value });
              }}
              showBasemapLabels={map.showBasemapLabels}
            />

            <AtmosphereField
              value={map.atmosphere}
              onChange={(value) => actions.updateMapSettings({ atmosphere: value })}
            />

            <ViewModeField
              value={map.viewMode}
              onChange={(value) => actions.updateMapSettings({ viewMode: value })}
            />

            <CameraModeField
              value={map.cameraMode}
              onChange={(value) => actions.updateMapSettings({ cameraMode: value })}
            />

            <PreviewOptionsField
              showClouds={preview.showClouds}
              showNearbyCities={preview.showNearbyCities}
              smoothCameraElevation={preview.smoothCameraElevation}
              dwellCameraMotion={preview.dwellCameraMotion}
              onShowCloudsChange={(value) => {
                actions.updatePreviewSettings({ showClouds: value });
              }}
              onShowNearbyCitiesChange={(value) => {
                actions.updatePreviewSettings({ showNearbyCities: value });
              }}
              onSmoothCameraElevationChange={(value) => {
                actions.updatePreviewSettings({ smoothCameraElevation: value });
              }}
              onDwellCameraMotionChange={(value) => {
                actions.updatePreviewSettings({ dwellCameraMotion: value });
              }}
            />
          </PanelSection>
        ) : null}

        {activeGroupId === 'style' ? (
          <PanelSection title="路线与视觉">
            <RouteSettingsField
              appearance={visual.routeAppearance}
              onAppearanceChange={actions.updateRouteAppearance}
            />

            <VehicleIconField
              value={visual.vehicleIcon}
              onChange={(value) => actions.updateVisualSettings({ vehicleIcon: value })}
            />

            <LabelStyleField
              appearance={visual.labelAppearance}
              onAppearanceChange={actions.updateLabelAppearance}
            />

            <MarkerStyleField
              value={visual.markerStyle}
              onChange={(value) => actions.updateVisualSettings({ markerStyle: value })}
            />
          </PanelSection>
        ) : null}

        {activeGroupId === 'output' ? (
          <PanelSection
            title="输出"
            meta={`${output.durationSeconds.toFixed(1)}s`}
          >
            <OutputSettingsField
              aspectRatio={output.aspectRatio}
              durationSeconds={output.durationSeconds}
              durationLocked={timeline.timingMode === 'manual'}
              onAspectRatioChange={(value) => actions.updateOutput({ aspectRatio: value })}
              onDurationChange={(value) => actions.updateOutput({ durationSeconds: value })}
              onResolutionTierChange={(value) => {
                actions.updateOutput({ resolutionTier: value });
              }}
              resolutionTier={output.resolutionTier}
            />

            <Button
              className={styles.exportButton}
              variant="inverted"
              onClick={onOpenExport}
            >
              <Download size={15} />
              导出视频
            </Button>
          </PanelSection>
        ) : null}
      </div>

    </aside>
  );
}
