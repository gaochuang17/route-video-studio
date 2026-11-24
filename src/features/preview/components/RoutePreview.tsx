import { useCallback, useMemo, useRef } from 'react';
import type { CSSProperties, MouseEvent as ReactMouseEvent } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import { CloudLayer } from '../../../graphics/CloudLayer';
import { PlaybackControls } from './PlaybackControls';
import { RouteOverlay } from './RouteOverlay';
import { StopMarkers } from './StopMarkers';
import { StopLabels } from './StopLabels';
import { NearbyCityMarkers } from './NearbyCityMarkers';
import { PreviewStatus } from './PreviewStatus';
import styles from './RoutePreview.module.css';
import { usePlaybackClock } from '../hooks/usePlaybackClock';
import { useMapRuntime } from '../hooks/useMapRuntime';
import { useFollowCamera } from '../hooks/useFollowCamera';
import { useRoutePaths } from '../hooks/useRoutePaths';
import { useAutoLabelLayout } from '../hooks/useAutoLabelLayout';
import { usePreviewProjection } from '../hooks/usePreviewProjection';
import { useOverviewCamera } from '../hooks/useOverviewCamera';
import { calculateTravelProgress } from '../../../lib/animation';
import {
  selectNearbyCities,
  type NearbyCity,
} from '../../../lib/nearbyCities';
import {
  isVectorBasemap,
  ROUTE_TERRAIN_ATTRIBUTION,
  resolveBasemapStyle,
} from '../../../lib/mapStyle';
import type {
  Atmosphere,
  AspectRatio,
  BasemapApiKeys,
  BasemapSource,
  LabelAppearance,
  MarkerStyle,
  Place,
  ResolutionTier,
  RouteAppearanceOverride,
  RouteLine,
  RouteState,
  ViewMode,
  CameraMode,
  VehicleIcon,
} from '../../../types';
import {
  formatOutputSize,
  getAspectRatioOption,
} from '../../../lib/outputFormats';
import {
  resolveRouteAppearance,
} from '../../../lib/routeAppearance';

type RoutePreviewProps = {
  route: RouteState;
  routeLine: RouteLine | null;
  routeDistanceKm: number;
  places: Place[];
  durationSeconds: number;
  aspectRatio: AspectRatio;
  resolutionTier: ResolutionTier;
  markerStyle: MarkerStyle;
  labelAppearance: Partial<LabelAppearance>;
  vehicleIcon: VehicleIcon;
  basemapSource: BasemapSource;
  apiKeys: BasemapApiKeys;
  atmosphere: Atmosphere;
  viewMode: ViewMode;
  cameraMode: CameraMode;
  routeAppearance: RouteAppearanceOverride;
  showClouds: boolean;
  showNearbyCities: boolean;
  showBasemapLabels: boolean;
  smoothCameraElevation: boolean;
  onOpenExport?: () => void;
};

const EMPTY_NEARBY_CITIES: NearbyCity[] = [];

export function RoutePreview({
  route,
  routeLine,
  routeDistanceKm,
  places,
  durationSeconds,
  aspectRatio,
  resolutionTier,
  markerStyle,
  labelAppearance,
  vehicleIcon,
  basemapSource,
  apiKeys,
  atmosphere,
  viewMode,
  cameraMode,
  routeAppearance,
  showClouds,
  showNearbyCities,
  showBasemapLabels,
  smoothCameraElevation,
  onOpenExport,
}: RoutePreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  // 跟随相机只在进入模式时过渡一次，之后随播放进度连续更新。
  const followCameraReadyRef = useRef(false);
  const followCameraTransitionUntilRef = useRef(0);
  const smoothedElevationRef = useRef<number[] | null>(null);

  const {
    basemapError,
    basemapMaxZoomRef,
    cameraControlRef,
    mapReady,
    mapRef,
    mapVersion,
    previewSize,
    styleLoading,
  } = useMapRuntime({
    apiKeys,
    aspectRatio,
    basemapSource,
    containerRef,
    showBasemapLabels,
    viewMode,
  });

  const resetFollowCamera = useCallback(() => {
    cameraControlRef.current = true;
    followCameraReadyRef.current = false;
    followCameraTransitionUntilRef.current = 0;
  }, []);
  const resumeCameraControl = useCallback(() => {
    cameraControlRef.current = true;
  }, []);

  const {
    playing,
    progress,
    restart,
    seekProgress,
    togglePlay,
  } = usePlaybackClock({
    durationSeconds,
    onManualSeek: resetFollowCamera,
    onRouteChange: resumeCameraControl,
    routeLine,
  });

  const nearbyCities = useMemo(() => {
    if (!routeLine) {
      return [] as NearbyCity[];
    }

    return selectNearbyCities(routeLine, places);
  }, [places, routeLine]);

  // 空数组必须是稳定引用，否则关闭参考城市后每帧都会重建取景回调。
  const overviewCities = showNearbyCities
    ? nearbyCities
    : EMPTY_NEARBY_CITIES;
  const aspectProfile = getAspectRatioOption(aspectRatio);
  const outputSizeText = formatOutputSize(aspectRatio, resolutionTier);
  const {
    canZoomIn,
    canZoomOut,
    fitMapOverview,
    overviewPadding,
    zoomMap,
  } = useOverviewCamera({
    mapRef,
    cameraControlRef,
    basemapMaxZoomRef,
    mapReady,
    previewHeight: previewSize.height,
    previewWidth: previewSize.width,
    aspectProfile,
    routeLine,
    overviewCities,
    cameraMode,
    progress,
    viewMode,
  });

  const elapsedSeconds = progress * durationSeconds;
  const travelProgress = calculateTravelProgress(
    elapsedSeconds,
    durationSeconds,
  );
  const routeScaleFactor = previewSize.width / 1080;
  const traveledDistanceKm = routeDistanceKm * travelProgress;
  const routeTheme = useMemo(
    () => resolveRouteAppearance(routeAppearance),
    [routeAppearance],
  );
  const basemapAttribution = resolveBasemapStyle(
    basemapSource,
    apiKeys,
  ).attribution;
  const previewAttribution =
    viewMode === 'flat'
      ? basemapAttribution
      : `${basemapAttribution} · ${ROUTE_TERRAIN_ATTRIBUTION}`;

  const {
    currentPoint,
    plannedDashedPath,
    plannedPath,
    routeSampler,
    stopRoutePositions,
    traveledDashedPath,
    traveledPath,
    traveledSegmentPaths,
    vehicleBearing,
  } = useRoutePaths({
    mapRef,
    mapReady,
    mapVersion,
    routeLine,
    places,
    routeTheme,
    routeScaleFactor,
    previewHeight: previewSize.height,
    previewWidth: previewSize.width,
    travelProgress,
    traveledDistanceKm,
  });

  /**
   * 自动方向只在路线、画幅或视角变化时重算一次；地图跟随移动不参与依赖。
   * 这样镜头逐帧移动时，标签相对标记的连接方向和间距不会被反复翻转。
   */
  const { autoLabelPlacements } = useAutoLabelLayout({
    mapRef,
    mapReady,
    routeLine,
    stopRoutePositions,
    previewHeight: previewSize.height,
    previewWidth: previewSize.width,
    routeTheme,
    routeScaleFactor,
    labelAppearance,
    showNearbyCities,
    viewMode,
  });

  useFollowCamera({
    apiKeys,
    basemapSource,
    cameraControlRef,
    cameraMode,
    currentPoint,
    followCameraReadyRef,
    followCameraTransitionUntilRef,
    mapReady,
    mapRef,
    overviewCities,
    overviewPadding,
    previewHeight: previewSize.height,
    previewWidth: previewSize.width,
    progress,
    routeLine,
    routeSampler,
    smoothCameraElevation,
    smoothedElevationRef,
    traveledDistanceKm,
    viewMode,
  });

  const {
    cityMarkers,
    stopMarkers,
    vehicle,
  } = usePreviewProjection({
    autoLabelPlacements,
    currentPoint,
    mapReady,
    mapRef,
    mapVersion,
    nearbyCities,
    previewHeight: previewSize.height,
    previewWidth: previewSize.width,
    routeDistanceKm,
    routeLine,
    stopRoutePositions,
    traveledDistanceKm,
    vehicleBearing,
  });

  const seek = (event: ReactMouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const nextProgress = Math.min(
      1,
      Math.max(0, (event.clientX - rect.left) / rect.width),
    );
    // 拖动进度也要更新跟随镜头；电影模式到达终点后仍会拉远。
    seekProgress(nextProgress);
  };

  return (
    <main
      className={styles.panel}
      style={
        {
          '--frame-ratio': aspectProfile.cssRatio,
          '--stage-ratio': String(aspectProfile.ratio),
        } as CSSProperties
      }
    >
      <div
        className="preview-stage"
        data-basemap-source={basemapSource}
        data-basemap-kind={
          isVectorBasemap(basemapSource, apiKeys) ? 'vector' : 'raster'
        }
        data-atmosphere={atmosphere}
        data-view-mode={viewMode}
        data-aspect-ratio={aspectRatio}
        data-resolution-tier={resolutionTier}
      >
        <div ref={containerRef} className="map-container" />

        {showClouds ? (
          <CloudLayer
            width={previewSize.width}
            height={previewSize.height}
            elapsedSeconds={elapsedSeconds}
          />
        ) : null}

        <RouteOverlay
          previewWidth={previewSize.width}
          previewHeight={previewSize.height}
          routeTheme={routeTheme}
          routeScaleFactor={routeScaleFactor}
          plannedPath={plannedPath}
          plannedDashedPath={plannedDashedPath}
          traveledPath={traveledPath}
          traveledDashedPath={traveledDashedPath}
          traveledSegmentPaths={traveledSegmentPaths}
          vehicle={vehicle}
          vehicleIcon={vehicleIcon}
        />

        <StopMarkers
          stopMarkers={stopMarkers}
          markerStyle={markerStyle}
          scaleFactor={routeScaleFactor}
        />

        <StopLabels
          stopMarkers={stopMarkers}
          elapsedSeconds={elapsedSeconds}
          travelProgress={travelProgress}
          labelAppearance={labelAppearance}
          scaleFactor={routeScaleFactor}
        />

        {showNearbyCities ? (
          <NearbyCityMarkers
            cityMarkers={cityMarkers}
            scaleFactor={routeScaleFactor}
          />
        ) : null}

        <PreviewStatus
          route={route}
          routeDistanceKm={routeDistanceKm}
          traveledDistanceKm={traveledDistanceKm}
          styleLoading={styleLoading}
          basemapError={basemapError}
        />
      </div>

      <PlaybackControls
        routeReady={Boolean(routeLine)}
        mapReady={mapReady}
        playing={playing}
        progress={progress}
        durationSeconds={durationSeconds}
        canZoomIn={canZoomIn}
        canZoomOut={canZoomOut}
        onTogglePlay={togglePlay}
        onRestart={restart}
        onZoomIn={() => zoomMap(1)}
        onZoomOut={() => zoomMap(-1)}
        onFitOverview={() => fitMapOverview()}
        onSeek={seek}
        onOpenExport={onOpenExport}
      />

      <p className={styles.attribution}>
        地图数据 {previewAttribution} · 路线服务 OSRM · 输出 {outputSizeText}
      </p>
    </main>
  );
}
