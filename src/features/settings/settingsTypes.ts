import type {
  AspectRatio,
  Atmosphere,
  BasemapApiKeys,
  BasemapSource,
  CameraMode,
  LabelAppearance,
  MarkerStyle,
  QuickPreset,
  ResolutionTier,
  RouteAppearanceOverride,
  VehicleIcon,
  ViewMode,
} from '../../types';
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
};

export type PreviewSettings = {
  showClouds: boolean;
  showNearbyCities: boolean;
  smoothCameraElevation: boolean;
};

export type ProjectSettings = {
  output: OutputSettings;
  map: MapSettings;
  visual: VisualSettings;
  preview: PreviewSettings;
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
  updateLabelAppearance: (patch: Partial<LabelAppearance>) => void;
  updateRouteAppearance: (patch: RouteAppearanceOverride) => void;
  changeApiKey: (provider: BasemapApiKeyProvider, value: string) => void;
  changeQuickPreset: (preset: QuickPreset) => void;
};

export type ProjectSettingsController = ProjectSettings & {
  actions: ProjectSettingsActions;
};
