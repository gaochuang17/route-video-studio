import maplibregl from 'maplibre-gl';
import {
  FOLLOW_CAMERA_BEARING,
  createFollowCameraPath,
  sampleFollowCameraCenter,
  type FollowCameraPath,
} from '../followCamera';
import { createOverviewBounds, type NearbyCity } from '../nearbyCities';
import { resolveViewModeRendering } from '../mapStyle';
import {
  getCameraResolutionScale,
  getLogicalViewport,
  toRenderCamera,
} from '../camera/renderScale';
import type { ExportSnapshot } from '../exportSnapshot';
import type { RouteSampler } from '../geo';
import {
  getAspectRatioOption,
} from '../outputFormats';
import type {
  CameraInstruction,
  ExportMapSession,
  ExportRendererOptions,
} from './types';
import { waitForMapIdle } from './session';

export function jumpToRenderCamera(
  map: maplibregl.Map,
  camera: {
    center: maplibregl.LngLat | { lng: number; lat: number };
    zoom: number;
    bearing: number;
    pitch: number;
  },
  renderWidth: number,
) {
  const renderCamera = toRenderCamera(camera, renderWidth);

  map.jumpTo({
    ...renderCamera,
    zoom: Math.min(
      map.getMaxZoom(),
      Math.max(map.getMinZoom(), renderCamera.zoom),
    ),
  });
}

export function getOverviewCamera(
  map: maplibregl.Map,
  snapshot: ExportSnapshot,
  cities: NearbyCity[],
  width: number,
) {
  const aspectProfile = getAspectRatioOption(snapshot.settings.aspectRatio);
  const logicalViewport = getLogicalViewport(aspectProfile.ratio);
  const safe = {
    top: logicalViewport.height * aspectProfile.safePadding.top,
    right: logicalViewport.width * aspectProfile.safePadding.right,
    bottom: logicalViewport.height * aspectProfile.safePadding.bottom,
    left: logicalViewport.width * aspectProfile.safePadding.left,
  };
  const camera = map.cameraForBounds(
    createOverviewBounds(snapshot.routeLine, cities),
    {
      padding: safe,
      bearing: 0,
      pitch: 0,
    },
  );
  const rawCenter = camera?.center;
  let center = map.getCenter();
  if (Array.isArray(rawCenter)) {
    center = new maplibregl.LngLat(rawCenter[0], rawCenter[1]);
  } else if (rawCenter && 'lng' in rawCenter) {
    center = new maplibregl.LngLat(rawCenter.lng, rawCenter.lat);
  } else if (rawCenter && 'lon' in rawCenter) {
    center = new maplibregl.LngLat(rawCenter.lon, rawCenter.lat);
  }

  return {
    center,
    zoom: camera
      ? (camera.zoom ?? map.getZoom()) -
        Math.log2(getCameraResolutionScale(width))
      : map.getZoom() -
        Math.log2(getCameraResolutionScale(width)),
    bearing: 0,
    pitch: resolveViewModeRendering(snapshot.viewMode).pitch,
  } satisfies CameraInstruction;
}

export function getFollowCamera(
  cameraPath: FollowCameraPath | null,
  traveledDistanceKm: number,
  viewMode: ExportSnapshot['viewMode'],
): CameraInstruction {
  if (!cameraPath) {
    throw new Error('无法创建导出跟随镜头。');
  }

  const safeCenter = sampleFollowCameraCenter(cameraPath, traveledDistanceKm);

  return {
    center: { lng: safeCenter.lng, lat: safeCenter.lat },
    zoom: cameraPath.zoom,
    bearing: FOLLOW_CAMERA_BEARING,
    pitch: resolveViewModeRendering(viewMode).pitch,
  } satisfies CameraInstruction;
}

/** 导出用成片画幅生成路径；画幅比例一致时，预览和导出会得到同一镜头节奏。 */
export function createExportCameraPath(
  map: maplibregl.Map,
  sampler: RouteSampler,
  overview: CameraInstruction,
  snapshot: ExportSnapshot,
  width: number,
) {
  const aspectProfile = getAspectRatioOption(snapshot.settings.aspectRatio);
  const logicalViewport = getLogicalViewport(aspectProfile.ratio);
  const scaleAdjustment = Math.log2(getCameraResolutionScale(width));

  return createFollowCameraPath(sampler, {
    followZoom: Math.min(
      map.getMaxZoom() - 0.2 - scaleAdjustment,
      overview.zoom + 1,
    ),
    viewportWidth: logicalViewport.width,
    viewportHeight: logicalViewport.height,
  });
}

/** 在正式编码前访问路线上的关键视野，让跟随镜头复用已缓存的卫星/地形瓦片。 */
export async function warmExportTiles(options: {
  session: ExportMapSession;
  snapshot: ExportSnapshot;
  overview: CameraInstruction;
  sampler: RouteSampler;
  cameraPath: FollowCameraPath | null;
  signal: AbortSignal;
  onStage: ExportRendererOptions['onStage'];
  totalFrames: number;
  width: number;
}) {
  const {
    session,
    snapshot,
    overview,
    sampler,
    cameraPath,
    signal,
    onStage,
    totalFrames,
    width,
  } = options;
  const { map } = session;

  onStage?.('正在加载全景底图', 0, totalFrames);
  jumpToRenderCamera(map, overview, width);
  await waitForMapIdle(map, signal, 10000);

  if (snapshot.cameraMode === 'overview' || sampler.totalDistanceKm <= 0) {
    return;
  }

  if (!cameraPath) {
    throw new Error('无法创建导出跟随镜头。');
  }

  const follow = getFollowCamera(cameraPath, 0, snapshot.viewMode);
  const followZoom = follow.zoom;
  const latitudeRadians = (overview.center.lat * Math.PI) / 180;
  const tileKm = (40075016.686 * Math.cos(latitudeRadians)) /
    (2 ** followZoom * 1000);
  // 采样密度低于瓦片边长，保证连续镜头覆盖不会漏掉相邻瓦片。
  const stepKm = Math.max(0.08, tileKm * 0.4);
  const sampleCount = Math.min(
    48,
    Math.max(12, Math.ceil(sampler.totalDistanceKm / stepKm) + 1),
  );

  for (let sampleIndex = 0; sampleIndex < sampleCount; sampleIndex += 1) {
    if (signal.aborted) {
      throw new DOMException('导出已取消。', 'AbortError');
    }

    const travelProgress = sampleIndex / Math.max(1, sampleCount - 1);
    const traveledDistanceKm = sampler.totalDistanceKm * travelProgress;
    onStage?.(
      `正在预热路线底图 ${sampleIndex + 1} / ${sampleCount}`,
      0,
      totalFrames,
    );
    jumpToRenderCamera(
      map,
      getFollowCamera(cameraPath, traveledDistanceKm, snapshot.viewMode),
      width,
    );
    await waitForMapIdle(map, signal, 7000);
  }
}
