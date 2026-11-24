import { RoutePreview } from './features/preview/components/RoutePreview';
import { createExportSnapshot } from './lib/exportSnapshot';
import { ExportDialog } from './features/export/components/ExportDialog';
import { useVideoExport } from './features/export/useVideoExport';
import { useItinerary } from './features/itinerary/useItinerary';
import { useRouteGeneration } from './features/itinerary/useRouteGeneration';
import { SettingsPanel } from './features/settings/components/SettingsPanel';
import { ProjectSettingsProvider, useProjectSettings } from './features/settings/ProjectSettingsProvider';
import styles from './App.module.css';

export default function App() {
  return (
    <ProjectSettingsProvider>
      <AppShell />
    </ProjectSettingsProvider>
  );
}

function AppShell() {
  const {
    places,
    addPlace,
    removePlace,
    movePlace,
    updateLabelPlacement,
    updateMarkerStyle,
  } = useItinerary();

  const {
    output,
    map,
    visual,
    preview,
  } = useProjectSettings();

  const { route, routeLine, routeDistanceKm } = useRouteGeneration(places);
  const exportController = useVideoExport();

  const exportRouteReady = Boolean(routeLine) && route.status === 'ready';
  const exportProjectName = places.map((place) => place.name).join('-');

  const startExport = async () => {
    if (!routeLine || route.status !== 'ready') {
      return;
    }

    const snapshot = createExportSnapshot({
      projectName: exportProjectName,
      routeLine,
      routeDistanceKm,
      places,
      durationSeconds: output.durationSeconds,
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
    });
    await exportController.startExport(snapshot);
  };

  const cancelExport = exportController.cancelExport;

  return (
    <div className={styles.layout}>
      <SettingsPanel
        places={places}
        route={route}
        onAddPlace={addPlace}
        onRemovePlace={removePlace}
        onMovePlace={movePlace}
        onLabelPlacementChange={updateLabelPlacement}
        onPlaceMarkerStyleChange={updateMarkerStyle}
      />

      <RoutePreview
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
        onOpenExport={() => {
          exportController.openExport(
            output.aspectRatio,
            output.resolutionTier,
          );
        }}
      />

      <ExportDialog
        open={exportController.open}
        routeReady={exportRouteReady}
        projectName={exportProjectName}
        durationSeconds={output.durationSeconds}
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
