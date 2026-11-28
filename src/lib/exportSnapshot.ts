import type { Feature, LineString } from 'geojson';
import type {
  Atmosphere,
  BasemapApiKeys,
  BasemapSource,
  CameraMode,
  LabelAppearance,
  MarkerStyle,
  Place,
  RouteAppearanceOverride,
  VehicleIcon,
  ViewMode,
} from '../types';
import type { CameraZoomKeyframe } from './timeline';
import type { ProjectTimelineTiming } from './timeline/projectTimeline';
import type { ExportSettings } from './exportConfig';

/**
 * 导出是一份不可变项目快照。
 * 渲染器只消费这份对象，不读取 React 状态，因此逐帧结果可复现。
 */
export type ExportSnapshot = {
  projectName: string;
  routeLine: Feature<LineString>;
  routeDistanceKm: number;
  places: Place[];
  durationSeconds: number;
  settings: ExportSettings;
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
  timelineTiming: ProjectTimelineTiming;
  cameraZoomKeyframes: CameraZoomKeyframe[];
  createdAt: number;
};

export function createExportSnapshot(input: Omit<ExportSnapshot, 'createdAt'>) {
  return Object.freeze({
    ...input,
    createdAt: Date.now(),
  });
}

