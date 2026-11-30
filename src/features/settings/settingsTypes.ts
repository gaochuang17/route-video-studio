import type {
  AspectRatio,
  Atmosphere,
  BasemapApiKeys,
  BasemapSource,
  CameraMode,
  LabelAppearance,
  MarkerStyle,
  QuickPreset,
  RouteShapeMode,
  ResolutionTier,
  RouteSimplificationStrength,
  RouteAppearanceOverride,
  VehicleIcon,
  ViewMode,
} from '../../types';
import type {
  CameraZoomKeyframe,
  TimelineTimingMode,
} from '../../lib/timeline';
import type { BasemapApiKeyProvider } from '../../types';

export type OutputSettings = {
  durationSeconds: number;
  aspectRatio: AspectRatio;
  resolutionTier: ResolutionTier;
};

export type MapSettings = {
  basemapSource: BasemapSource;
  apiKeys: BasemapApiKeys;
  atmosphere: Atmosphere;
  viewMode: ViewMode;
  cameraMode: CameraMode;
  showBasemapLabels: boolean;
};

export type VisualSettings = {
  markerStyle: MarkerStyle;
  labelAppearance: Partial<LabelAppearance>;
  vehicleIcon: VehicleIcon;
  routeAppearance: RouteAppearanceOverride;
  routeShapeMode: RouteShapeMode;
  routeSimplificationStrength: RouteSimplificationStrength;
};

export type PreviewSettings = {
  showClouds: boolean;
  showNearbyCities: boolean;
  smoothCameraElevation: boolean;
  dwellCameraMotion: boolean;
};

export type TimelineSettings = {
  timingMode: TimelineTimingMode;
  legDurationOverrides: Record<string, number>;
  cameraZoomKeyframes: CameraZoomKeyframe[];
};

export type ProjectSettings = {
  output: OutputSettings;
  map: MapSettings;
  visual: VisualSettings;
  preview: PreviewSettings;
  timeline: TimelineSettings;
};

export type ProjectSettingsActions = {
  updateOutput: (patch: Partial<OutputSettings>) => void;
  updateMapSettings: (
    patch: Partial<Omit<MapSettings, 'apiKeys'>>,
  ) => void;
  updateVisualSettings: (
    patch: Partial<Omit<VisualSettings, 'labelAppearance' | 'routeAppearance'>>,
  ) => void;
  updatePreviewSettings: (patch: Partial<PreviewSettings>) => void;
  updateCameraZoomKeyframes: (keyframes: CameraZoomKeyframe[]) => void;
  updateTimelineTiming: (patch: Partial<Pick<
    TimelineSettings,
    'timingMode' | 'legDurationOverrides'
  >>) => void;
  updateLabelAppearance: (patch: Partial<LabelAppearance>) => void;
  updateRouteAppearance: (patch: RouteAppearanceOverride) => void;
  changeApiKey: (provider: BasemapApiKeyProvider, value: string) => void;
  changeQuickPreset: (preset: QuickPreset) => void;
};

export type ProjectSettingsController = ProjectSettings & {
  actions: ProjectSettingsActions;
};
