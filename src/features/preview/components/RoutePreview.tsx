import {
  useCallback,
  useEffect,
  forwardRef,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import type { CSSProperties } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import { CloudLayer } from '../../../graphics/CloudLayer';
import { PlaybackControls } from './PlaybackControls';
import type { TimelineSelection } from './timelineSelection';
import { RouteOverlay } from './RouteOverlay';
import { StopMarkers } from './StopMarkers';
import { StopLabels } from './StopLabels';
import { NearbyCityMarkers } from './NearbyCityMarkers';
import { PreviewStatus } from './PreviewStatus';
import styles from './RoutePreview.module.css';
import { usePlaybackClock } from '../hooks/usePlaybackClock';
import { useMapRuntime, CHINA_OVERVIEW } from '../hooks/useMapRuntime';
import { useFollowCamera } from '../hooks/useFollowCamera';
import { useTimelineCamera } from '../hooks/useTimelineCamera';
import { useRoutePaths } from '../hooks/useRoutePaths';
import { useAutoLabelLayout } from '../hooks/useAutoLabelLayout';
import { usePreviewProjection } from '../hooks/usePreviewProjection';
import { useOverviewCamera } from '../hooks/useOverviewCamera';
import {
  sampleItineraryTimeline,
  type CameraZoomKeyframe,
  type TimelineTimingMode,
} from '../../../lib/timeline';
import { createProjectTimeline } from '../../../lib/timeline/projectTimeline';
import {
  selectNearbyCities,
  type NearbyCity,
} from '../../../lib/nearbyCities';
import { isVectorBasemap } from '../../../lib/mapStyle';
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
import { getAspectRatioOption } from '../../../lib/outputFormats';
import { getCameraResolutionScale } from '../../../lib/camera/renderScale';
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
  dwellCameraMotion: boolean;
  timingMode: TimelineTimingMode;
  legDurationOverrides: Record<string, number>;
  cameraZoomKeyframes: CameraZoomKeyframe[];
  onCameraZoomKeyframesChange: (keyframes: CameraZoomKeyframe[]) => void;
  selection: TimelineSelection | null;
  onSelectionChange: (selection: TimelineSelection | null) => void;
  onOpenExport: () => void;
  onPlaybackChange?: (info: RoutePlaybackInfo) => void;
};

export type RoutePlaybackInfo = {
  playing: boolean;
  progress: number;
  durationSeconds: number;
  canZoomIn: boolean;
  canZoomOut: boolean;
  mapReady: boolean;
};

export type RoutePreviewHandle = {
  seek: (seconds: number) => void;
  togglePlay: () => void;
  restart: () => void;
  zoom: (direction: 1 | -1) => void;
  fitOverview: () => void;
  addKeyframeAtPlayhead: () => void;
};

const EMPTY_NEARBY_CITIES: NearbyCity[] = [];

export const RoutePreview = forwardRef<RoutePreviewHandle, RoutePreviewProps>(
  function RoutePreview({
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
  dwellCameraMotion,
  timingMode,
  legDurationOverrides,
  cameraZoomKeyframes,
  onCameraZoomKeyframesChange,
  selection,
  onSelectionChange,
  onOpenExport,
  onPlaybackChange,
}: RoutePreviewProps,
  ref,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  // 跟随相机只在进入模式时过渡一次，之后随播放进度连续更新。
  const followCameraReadyRef = useRef(false);
  const followCameraTransitionUntilRef = useRef(0);
  const smoothedElevationRef = useRef<number[] | null>(null);
  const cameraPitchOverrideRef = useRef({
    active: false,
    value: null as number | null,
  });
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
    cameraPitchOverrideRef,
  });

  const resetFollowCamera = useCallback(() => {
    cameraControlRef.current = true;
    // 时间轴 scrubbing 是确定性的逐帧定位，不应重新进入 450ms 过渡窗口；
    // 否则路线覆盖层先更新，相机要等过渡结束才追上播放头。
    followCameraReadyRef.current = true;
    followCameraTransitionUntilRef.current = 0;
  }, []);
  const resumeCameraControl = useCallback(() => {
    cameraControlRef.current = true;
  }, []);

  useEffect(() => {
    if (places.length > 0 || !mapReady) {
      return;
    }

    const map = mapRef.current;

    if (!map) {
      return;
    }

    cameraControlRef.current = true;
    map.fitBounds(CHINA_OVERVIEW.bounds, {
      padding: 24,
      duration: 600,
    });
  }, [mapReady, mapRef, places.length]);

  const itineraryTimeline = useMemo(() => createProjectTimeline({
    routeLine,
    routeDistanceKm,
    places,
    targetDurationSeconds: durationSeconds,
    timingMode,
    legDurationOverrides,
  }), [
    durationSeconds,
    legDurationOverrides,
    places,
    routeDistanceKm,
    routeLine,
    timingMode,
  ]);
  const timelineDuration = itineraryTimeline?.durationSeconds ?? durationSeconds;

  const {
    playing,
    progress,
    restart,
    seekSeconds,
    togglePlay,
  } = usePlaybackClock({
    durationSeconds: timelineDuration,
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

  const timelineSample = useMemo(
    () => sampleItineraryTimeline(
      itineraryTimeline ?? {
        durationSeconds: timelineDuration,
        totalDistanceKm: 0,
        requestedDwellSeconds: 0,
        dwellSeconds: 0,
        travelSeconds: 0,
        timingMode,
        segments: [],
      },
      progress * timelineDuration,
    ),
    [itineraryTimeline, progress, timelineDuration],
  );
  const elapsedSeconds = timelineSample.elapsedSeconds;
  const travelProgress = timelineSample.travelProgress;
  const routeScaleFactor = previewSize.width / 1080;
  const traveledDistanceKm = routeDistanceKm * travelProgress;
  const routeTheme = useMemo(
    () => resolveRouteAppearance(routeAppearance),
    [routeAppearance],
  );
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
    aspectRatio: aspectProfile.ratio,
    progress,
    routeLine,
    routeSampler,
    smoothCameraElevation,
    smoothedElevationRef,
    traveledDistanceKm,
    viewMode,
  });

  useTimelineCamera({
    mapRef,
    mapReady,
    cameraZoomKeyframes,
    elapsedSeconds,
    renderWidth: previewSize.width,
    timeline: itineraryTimeline,
    dwellCameraMotion,
    cameraPitchOverrideRef,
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

  const addKeyframeAtPlayhead = useCallback(() => {
    const map = mapRef.current;
    const zoom = map
      ? Math.min(map.getMaxZoom(), Math.max(map.getMinZoom(), map.getZoom()))
      : 10;
    const logicalZoom = Math.max(
      2,
      Math.min(
        22,
        zoom - Math.log2(getCameraResolutionScale(previewSize.width)),
      ),
    );

    const keyframe: CameraZoomKeyframe = {
      id: crypto.randomUUID(),
      seconds: elapsedSeconds,
      zoom: logicalZoom,
      easing: 'smooth',
    };

    onCameraZoomKeyframesChange([...cameraZoomKeyframes, keyframe]);
    onSelectionChange({ kind: 'keyframe', id: keyframe.id });
  }, [
    cameraZoomKeyframes,
    elapsedSeconds,
    mapRef,
    onCameraZoomKeyframesChange,
    onSelectionChange,
  ]);

  useEffect(() => {
    if (selection?.kind !== 'keyframe') {
      return;
    }

    const selectedKeyframe = cameraZoomKeyframes.find(
      (keyframe) => keyframe.id === selection.id,
    );

    if (selectedKeyframe) {
      seekSeconds(selectedKeyframe.seconds);
    }
  }, [
    cameraZoomKeyframes,
    seekSeconds,
    selection,
  ]);

  const playbackReportRef = useRef('');

  useImperativeHandle(ref, () => ({
    seek: seekSeconds,
    togglePlay,
    restart,
    zoom: zoomMap,
    fitOverview: fitMapOverview,
    addKeyframeAtPlayhead,
  }), [
    addKeyframeAtPlayhead,
    fitMapOverview,
    restart,
    seekSeconds,
    togglePlay,
    zoomMap,
  ]);

  useEffect(() => {
    const roundedProgress = Math.round(progress * 200) / 200;
    const reportKey = [
      playing,
      roundedProgress,
      timelineDuration,
      canZoomIn,
      canZoomOut,
      mapReady,
    ].join('|');

    if (playbackReportRef.current === reportKey) {
      return;
    }

    playbackReportRef.current = reportKey;
    onPlaybackChange?.({
      playing,
      progress: roundedProgress,
      durationSeconds: timelineDuration,
      canZoomIn,
      canZoomOut,
      mapReady,
    });
  }, [
    canZoomIn,
    canZoomOut,
    mapReady,
    onPlaybackChange,
    playing,
    progress,
    timelineDuration,
  ]);

  return (
    <main
      className={styles.panel}
      style={
        {
          '--frame-ratio': aspectProfile.cssRatio,
        } as CSSProperties
      }
    >
      <div className={styles.upper}>
        <div className={styles.stageArea}>
          <div className={styles.workspace}>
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
                styleLoading={styleLoading}
                basemapError={basemapError}
              />
            </div>
          </div>
        </div>

      </div>

      <div className={styles.controlsArea}>
        <PlaybackControls
          routeReady={Boolean(routeLine) && route.status === 'ready'}
          mapReady={mapReady}
          playing={playing}
          progress={progress}
          durationSeconds={timelineDuration}
          canZoomIn={canZoomIn}
          canZoomOut={canZoomOut}
          onTogglePlay={togglePlay}
          onRestart={restart}
          onZoomIn={() => zoomMap(1)}
          onZoomOut={() => zoomMap(-1)}
          onFitOverview={() => fitMapOverview()}
          onSeek={seekSeconds}
          onOpenExport={onOpenExport}
        />
      </div>
    </main>
    );
  },
);
