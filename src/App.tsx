import { useCallback, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  RoutePreview,
  type RoutePlaybackInfo,
  type RoutePreviewHandle,
} from './features/preview/components/RoutePreview';
import { TimelineConsole } from './features/preview/components/TimelineConsole';
import { TimelineInspector } from './features/preview/components/TimelineInspector';
import type { TimelineSelection } from './features/preview/components/timelineSelection';
import { createExportSnapshot } from './lib/exportSnapshot';
import { ExportDialog } from './features/export/components/ExportDialog';
import { useVideoExport } from './features/export/useVideoExport';
import { useItinerary } from './features/itinerary/useItinerary';
import { useRouteGeneration } from './features/itinerary/useRouteGeneration';
import { SettingsPanel } from './features/settings/components/SettingsPanel';
import { ProjectSettingsProvider, useProjectSettings } from './features/settings/ProjectSettingsProvider';
import styles from './App.module.css';
import { createProjectTimeline } from './lib/timeline/projectTimeline';
import {
  ROUTE_TERRAIN_ATTRIBUTION,
  resolveBasemapStyle,
} from './lib/mapStyle';
import { formatOutputSize, getAspectRatioOption } from './lib/outputFormats';

export default function App() {
  return (
    <ProjectSettingsProvider>
      <AppShell />
    </ProjectSettingsProvider>
  );
}

function AppShell() {
  const previewRef = useRef<RoutePreviewHandle | null>(null);
  const [selection, setSelection] = useState<TimelineSelection | null>(null);
  const [playback, setPlayback] = useState<RoutePlaybackInfo>({
    playing: false,
    progress: 0,
    durationSeconds: 0,
    canZoomIn: true,
    canZoomOut: true,
    mapReady: false,
  });

  const {
    places,
    addPlace,
    removePlace,
    movePlace,
    updateLabelPlacement,
    updateMarkerStyle,
    updatePauseSeconds,
  } = useItinerary();

  const {
    output,
    map,
    visual,
    preview,
    timeline,
    actions,
  } = useProjectSettings();

  const { route, routeLine, routeDistanceKm } = useRouteGeneration(
    places,
    visual.routeShapeMode,
    visual.routeSimplificationStrength,
  );
  const exportController = useVideoExport();
  const playbackTimeline = useMemo(() => createProjectTimeline({
    routeLine,
    routeDistanceKm,
    places,
    targetDurationSeconds: output.durationSeconds,
    timingMode: timeline.timingMode,
    legDurationOverrides: timeline.legDurationOverrides,
  }), [
    output.durationSeconds,
    places,
    routeDistanceKm,
    routeLine,
    timeline.legDurationOverrides,
    timeline.timingMode,
  ]);
  const playbackDurationSeconds = playbackTimeline?.durationSeconds ??
    output.durationSeconds;

  const exportRouteReady = Boolean(routeLine) && route.status === 'ready';
  const exportProjectName = places.map((place) => place.name).join('-');
  const outputSizeText = formatOutputSize(
    output.aspectRatio,
    output.resolutionTier,
  );
  const stageRatio = getAspectRatioOption(output.aspectRatio).ratio;
  const attribution = useMemo(() => {
    const basemapAttribution = resolveBasemapStyle(
      map.basemapSource,
      map.apiKeys,
    ).attribution;

    return map.viewMode === 'flat'
      ? basemapAttribution
      : `${basemapAttribution} · ${ROUTE_TERRAIN_ATTRIBUTION}`;
  }, [map.apiKeys, map.basemapSource, map.viewMode]);

  const handlePlaybackChange = useCallback((info: RoutePlaybackInfo) => {
    setPlayback(info);
  }, []);
  const openExport = useCallback(() => {
    exportController.openExport(output.aspectRatio, output.resolutionTier);
  }, [exportController, output.aspectRatio, output.resolutionTier]);

  const startExport = async () => {
    if (!routeLine || route.status !== 'ready') {
      return;
    }

    const snapshot = createExportSnapshot({
      projectName: exportProjectName,
      routeLine,
      routeDistanceKm,
      places,
      durationSeconds: playbackDurationSeconds,
      settings: exportController.settings,
      markerStyle: visual.markerStyle,
      labelAppearance: visual.labelAppearance,
      vehicleIcon: visual.vehicleIcon,
      basemapSource: map.basemapSource,
      apiKeys: map.apiKeys,
      atmosphere: map.atmosphere,
      viewMode: map.viewMode,
      cameraMode: map.cameraMode,
      routeAppearance: visual.routeAppearance,
      showClouds: preview.showClouds,
      showNearbyCities: preview.showNearbyCities,
      showBasemapLabels: map.showBasemapLabels,
      smoothCameraElevation: preview.smoothCameraElevation,
      dwellCameraMotion: preview.dwellCameraMotion,
      timelineTiming: {
        timingMode: timeline.timingMode,
        legDurationOverrides: timeline.legDurationOverrides,
      },
      cameraZoomKeyframes: timeline.cameraZoomKeyframes,
    });
    await exportController.startExport(snapshot);
  };

  const cancelExport = exportController.cancelExport;

  return (
    <div
      className={styles.layout}
      style={{ '--stage-ratio': String(stageRatio) } as CSSProperties}
    >
      <div className={styles.manifest}>
        <SettingsPanel
          places={places}
          onAddPlace={addPlace}
          onRemovePlace={removePlace}
          onMovePlace={movePlace}
          onLabelPlacementChange={updateLabelPlacement}
          onPlaceMarkerStyleChange={updateMarkerStyle}
          onPauseChange={updatePauseSeconds}
          onOpenExport={openExport}
        />
      </div>

      <div className={styles.preview}>
        <RoutePreview
          ref={previewRef}
          route={route}
          routeLine={routeLine}
          routeDistanceKm={routeDistanceKm}
          places={places}
          durationSeconds={output.durationSeconds}
          aspectRatio={output.aspectRatio}
          resolutionTier={output.resolutionTier}
          basemapSource={map.basemapSource}
          apiKeys={map.apiKeys}
          markerStyle={visual.markerStyle}
          labelAppearance={visual.labelAppearance}
          vehicleIcon={visual.vehicleIcon}
          atmosphere={map.atmosphere}
          viewMode={map.viewMode}
          cameraMode={map.cameraMode}
          routeAppearance={visual.routeAppearance}
          showClouds={preview.showClouds}
          showNearbyCities={preview.showNearbyCities}
          showBasemapLabels={map.showBasemapLabels}
          smoothCameraElevation={preview.smoothCameraElevation}
          dwellCameraMotion={preview.dwellCameraMotion}
          timingMode={timeline.timingMode}
          legDurationOverrides={timeline.legDurationOverrides}
          cameraZoomKeyframes={timeline.cameraZoomKeyframes}
          onCameraZoomKeyframesChange={actions.updateCameraZoomKeyframes}
          onSelectionChange={setSelection}
          selection={selection}
          onOpenExport={openExport}
          onPlaybackChange={handlePlaybackChange}
        />
      </div>

      <aside className={styles.dock} aria-label="属性面板">
        <TimelineInspector
          selection={selection}
          timeline={playbackTimeline}
          places={places}
          cameraZoomKeyframes={timeline.cameraZoomKeyframes}
          timingMode={timeline.timingMode}
          legDurationOverrides={timeline.legDurationOverrides}
          onKeyframesChange={actions.updateCameraZoomKeyframes}
          onTimelineTimingChange={actions.updateTimelineTiming}
          onDwellChange={updatePauseSeconds}
          onClose={() => setSelection(null)}
        />
      </aside>

      <div className={styles.console}>
        <TimelineConsole
          places={places}
          timeline={playbackTimeline}
          elapsedSeconds={playback.progress * playbackDurationSeconds}
          durationSeconds={playbackDurationSeconds}
          routeReady={exportRouteReady}
          cameraZoomKeyframes={timeline.cameraZoomKeyframes}
          selection={selection}
          timingMode={timeline.timingMode}
          onSeek={(seconds) => previewRef.current?.seek(seconds)}
          onAddKeyframe={() => previewRef.current?.addKeyframeAtPlayhead()}
          onKeyframesChange={actions.updateCameraZoomKeyframes}
          onSelectionChange={setSelection}
          onTimelineTimingChange={actions.updateTimelineTiming}
        />
      </div>

      <footer className={styles.statusBar}>
        <span>
          地图数据 {attribution} · 路线服务 OSRM · 输出 {outputSizeText}
        </span>
      </footer>

      <ExportDialog
        open={exportController.open}
        routeReady={exportRouteReady}
        projectName={exportProjectName}
        durationSeconds={playbackDurationSeconds}
        cameraMode={map.cameraMode}
        aspectRatio={output.aspectRatio}
        resolutionTier={output.resolutionTier}
        basemapSource={map.basemapSource}
        apiKeys={map.apiKeys}
        exportSettings={exportController.settings}
        progress={exportController.progress}
        onSettingsChange={exportController.setSettings}
        onStart={() => void startExport()}
        onCancel={cancelExport}
        onClose={exportController.closeExport}
      />
    </div>
  );
}
