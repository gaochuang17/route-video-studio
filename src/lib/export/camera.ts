import maplibregl from 'maplibre-gl';
import {
  FOLLOW_CAMERA_BEARING,
  createFollowCameraPath,
  sampleFollowCameraCenter,
  type FollowCameraPath,
} from '../followCamera';
import { createOverviewBounds, type NearbyCity } from '../nearbyCities';
import { resolveViewModeRendering } from '../mapStyle';
import type { ExportSnapshot } from '../exportSnapshot';
import type { RouteSampler } from '../geo';
import { getOutputSize } from '../outputFormats';
import type {
  CameraInstruction,
  ExportMapSession,
  ExportRendererOptions,
} from './types';
import { waitForMapIdle } from './session';

export function getOverviewCamera(
  map: maplibregl.Map,
  snapshot: ExportSnapshot,
  cities: NearbyCity[],
  width: number,
  height: number,
) {
  const option = getOutputSize(
    snapshot.settings.aspectRatio,
    snapshot.settings.resolutionTier,
  );
  const aspect = option.width / option.height;
  const safe = {
    top: height * (aspect >= 16 / 9 ? 0.148 : 0.155),
    right: width * (aspect >= 16 / 9 ? 0.0677 : 0.1),
    bottom: height * (aspect >= 16 / 9 ? 0.125 : 0.14),
    left: width * (aspect >= 16 / 9 ? 0.0625 : 0.1),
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
    zoom: camera?.zoom ?? map.getZoom(),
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
  width: number,
  height: number,
) {
  return createFollowCameraPath(sampler, {
    followZoom: Math.min(map.getMaxZoom() - 0.2, overview.zoom + 1),
    viewportWidth: width,
    viewportHeight: height,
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
  } = options;
  const { map } = session;

  onStage?.('正在加载全景底图', 0, totalFrames);
  map.jumpTo(overview);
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
    map.jumpTo(getFollowCamera(cameraPath, traveledDistanceKm, snapshot.viewMode));
    await waitForMapIdle(map, signal, 7000);
  }
}
