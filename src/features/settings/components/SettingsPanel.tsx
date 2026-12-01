import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  CloudSun,
  Download,
  Frame,
  Layers,
  ListOrdered,
  Map,
  MapPin,
  Palette,
  Search,
  Sparkles,
  Spline,
  Tags,
  Timer,
  ToggleRight,
  Video,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import styles from './SettingsPanel.module.css';
import { Button } from '../../../ui/Button';
import type {
  LabelPlacement,
  MarkerStyle,
  Place,
} from '../../../types';
import { useProjectSettings } from '../ProjectSettingsProvider';
import {
  getActiveQuickPreset,
  getAtmosphereName,
  getQuickPresetName,
  getViewModeName,
} from '../../../lib/videoStyles';
import { getBasemapSourceName } from '../../../lib/basemaps';
import { getCameraModeName } from '../../../lib/cameraModes';
import { formatOutputSize } from '../../../lib/outputFormats';
import { BasemapField } from '../../styling/components/BasemapField';
import { AtmosphereField } from '../../styling/components/AtmosphereField';
import { CameraModeField } from '../../styling/components/CameraModeField';
import { MarkerStyleField } from '../../styling/components/MarkerStyleField';
import { LabelStyleField } from '../../styling/components/LabelStyleField';
import {
  OutputDurationField,
  OutputFormatField,
} from '../../styling/components/OutputSettingsField';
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

type SettingsGroupProps = {
  icon: LucideIcon;
  title: string;
  meta: string;
  children: ReactNode;
};

function SettingsGroup({ icon: Icon, title, meta, children }: SettingsGroupProps) {
  return (
    <section className={styles.settingsGroup}>
      <header className={styles.groupHeader}>
        <span className={styles.groupIcon}>
          <Icon size={14} />
        </span>
        <div className={styles.groupTitle}>
          <h3>{title}</h3>
          <span>{meta}</span>
        </div>
      </header>
      <div className={styles.groupBody}>{children}</div>
    </section>
  );
}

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
  const routeStyleMeta = isRouteAppearanceCustom ? '已自定义' : '默认样式';
  const elementStyleMeta = visual.markerStyle === 'dot' ? '圆点标记' : '自定义标记';
  const labelStyleMeta = isLabelAppearanceCustom ? '自定义字体' : '默认字体';
  const scenePresetMeta = quickPreset
    ? getQuickPresetName(quickPreset)
    : '自定义';
  const scenePresetSummary = [
    getBasemapSourceName(map.basemapSource),
    getAtmosphereName(map.atmosphere),
    getViewModeName(map.viewMode),
  ].join(' · ');
  const sceneMeta = getBasemapSourceName(map.basemapSource);
  const atmosphereMeta = getAtmosphereName(map.atmosphere);
  const cameraMeta = `${getViewModeName(map.viewMode)} · ${getCameraModeName(map.cameraMode)}`;
  const enabledPreviewCount = [
    preview.smoothCameraElevation,
    preview.dwellCameraMotion,
    preview.showClouds,
    preview.showNearbyCities,
  ].filter(Boolean).length;
  const itineraryPauseSeconds = places.reduce(
    (total, place) => total + (place.pauseSeconds ?? 0),
    0,
  );
  const itineraryMeta = places.length === 0
    ? '待添加'
    : `${places.length} 地点 · ${itineraryPauseSeconds.toFixed(1).replace(/\.0$/, '')}s 停留`;
  const outputMeta = `${output.aspectRatio} · ${output.resolutionTier.toUpperCase()} · ${formatOutputSize(output.aspectRatio, output.resolutionTier)}`;
  const durationMeta = timeline.timingMode === 'manual'
    ? '由分段推导'
    : `${output.durationSeconds.toFixed(1)}s`;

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
          <div className={styles.settingsLayout}>
            <SettingsGroup icon={Search} title="添加地点" meta="搜索 · 坐标">
              <PlaceSearch onAddPlace={onAddPlace} />
            </SettingsGroup>

            <SettingsGroup icon={ListOrdered} title="行程顺序" meta={itineraryMeta}>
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
            </SettingsGroup>
          </div>
        ) : null}

        {activeGroupId === 'scene' ? (
          <div className={styles.settingsLayout}>
            <SettingsGroup icon={Sparkles} title="场景预设" meta={scenePresetMeta}>
              <QuickPresetField
                value={quickPreset}
                compositionSummary={scenePresetSummary}
                onChange={actions.changeQuickPreset}
              />
            </SettingsGroup>

            <SettingsGroup icon={Layers} title="底图" meta={sceneMeta}>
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
            </SettingsGroup>

            <SettingsGroup icon={Video} title="视角与镜头" meta={cameraMeta}>
              <ViewModeField
                value={map.viewMode}
                onChange={(value) => actions.updateMapSettings({ viewMode: value })}
              />

              <CameraModeField
                value={map.cameraMode}
                onChange={(value) => actions.updateMapSettings({ cameraMode: value })}
              />
            </SettingsGroup>

            <SettingsGroup icon={ToggleRight} title="画面增强" meta={`${enabledPreviewCount}/4 开启`}>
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
            </SettingsGroup>

            <SettingsGroup icon={CloudSun} title="画面氛围" meta={atmosphereMeta}>
              <AtmosphereField
                value={map.atmosphere}
                onChange={(value) => actions.updateMapSettings({ atmosphere: value })}
              />
            </SettingsGroup>
          </div>
        ) : null}

        {activeGroupId === 'style' ? (
          <div className={styles.settingsLayout}>
            <SettingsGroup icon={Spline} title="路线" meta={routeStyleMeta}>
              <RouteSettingsField
                appearance={visual.routeAppearance}
                onAppearanceChange={actions.updateRouteAppearance}
                routeShapeMode={visual.routeShapeMode}
                routeSimplificationStrength={visual.routeSimplificationStrength}
                onRouteShapeModeChange={(value) => {
                  actions.updateVisualSettings({ routeShapeMode: value });
                }}
                onRouteSimplificationStrengthChange={(value) => {
                  actions.updateVisualSettings({
                    routeSimplificationStrength: value,
                  });
                }}
              />
            </SettingsGroup>

            <SettingsGroup
              icon={MapPin}
              title="地图元素"
              meta={elementStyleMeta}
            >
              <VehicleIconField
                value={visual.vehicleIcon}
                onChange={(value) => actions.updateVisualSettings({ vehicleIcon: value })}
              />

              <MarkerStyleField
                value={visual.markerStyle}
                onChange={(value) => actions.updateVisualSettings({ markerStyle: value })}
              />
            </SettingsGroup>

            <SettingsGroup icon={Tags} title="标签" meta={labelStyleMeta}>
              <LabelStyleField
                appearance={visual.labelAppearance}
                onAppearanceChange={actions.updateLabelAppearance}
              />
            </SettingsGroup>
          </div>
        ) : null}

        {activeGroupId === 'output' ? (
          <div className={styles.settingsLayout}>
            <SettingsGroup icon={Frame} title="画面规格" meta={outputMeta}>
              <OutputFormatField
              aspectRatio={output.aspectRatio}
              onAspectRatioChange={(value) => actions.updateOutput({ aspectRatio: value })}
              onResolutionTierChange={(value) => {
                actions.updateOutput({ resolutionTier: value });
              }}
              resolutionTier={output.resolutionTier}
            />
            </SettingsGroup>

            <SettingsGroup icon={Timer} title="时长" meta={durationMeta}>
              <OutputDurationField
                durationSeconds={output.durationSeconds}
                durationLocked={timeline.timingMode === 'manual'}
                onDurationChange={(value) => actions.updateOutput({ durationSeconds: value })}
              />
            </SettingsGroup>

            <SettingsGroup icon={Download} title="导出" meta={outputMeta}>
              <Button
                className={styles.exportButton}
                variant="inverted"
                onClick={onOpenExport}
              >
                <Download size={15} />
                导出视频
              </Button>
            </SettingsGroup>
          </div>
        ) : null}
      </div>

    </aside>
  );
}
