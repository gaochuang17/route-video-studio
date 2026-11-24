import styles from './SettingsPanel.module.css';
import { PanelSection } from '../../../ui/PanelSection';
import type {
  LabelPlacement,
  MarkerStyle,
  Place,
  RouteState,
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
import { RouteStatus } from '../../itinerary/components/RouteStatus';
import { PlaceSearch } from '../../itinerary/components/PlaceSearch';
import { PlaceList } from '../../itinerary/components/PlaceList';

type SettingsPanelProps = {
  places: Place[];
  route: RouteState;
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
};

export function SettingsPanel({
  places,
  route,
  onAddPlace,
  onRemovePlace,
  onMovePlace,
  onLabelPlacementChange,
  onPlaceMarkerStyleChange,
}: SettingsPanelProps) {
  const { output, map, visual, preview, actions } = useProjectSettings();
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
      <div className={styles.scrollArea}>
        <PlaceSearch onAddPlace={onAddPlace} />

        <PanelSection title="行程顺序" meta={`${places.length} 个地点`}>
          {places.length === 0 ? (
            <p className={styles.emptyHint}>
              先添加两个地点，系统会自动生成导航路线。
            </p>
          ) : (
            <PlaceList
              places={places}
              onLabelPlacementChange={onLabelPlacementChange}
              onMarkerStyleChange={onPlaceMarkerStyleChange}
              onMovePlace={onMovePlace}
              onRemovePlace={onRemovePlace}
            />
          )}
        </PanelSection>

        <PanelSection
          title="视频设置"
          meta={`${output.durationSeconds.toFixed(1)}s`}
        >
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

          <OutputSettingsField
            aspectRatio={output.aspectRatio}
            durationSeconds={output.durationSeconds}
            onAspectRatioChange={(value) => actions.updateOutput({ aspectRatio: value })}
            onDurationChange={(value) => actions.updateOutput({ durationSeconds: value })}
            onResolutionTierChange={(value) => {
              actions.updateOutput({ resolutionTier: value });
            }}
            resolutionTier={output.resolutionTier}
          />

          <PreviewOptionsField
            showClouds={preview.showClouds}
            showNearbyCities={preview.showNearbyCities}
            smoothCameraElevation={preview.smoothCameraElevation}
            onShowCloudsChange={(value) => {
              actions.updatePreviewSettings({ showClouds: value });
            }}
            onShowNearbyCitiesChange={(value) => {
              actions.updatePreviewSettings({ showNearbyCities: value });
            }}
            onSmoothCameraElevationChange={(value) => {
              actions.updatePreviewSettings({ smoothCameraElevation: value });
            }}
          />
        </PanelSection>
      </div>

      <RouteStatus route={route} />
    </aside>
  );
}
