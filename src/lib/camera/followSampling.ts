import type { LngLat } from '../../types';
import { clamp } from './routeProjection';
import type { FollowCameraPath } from './types';

export type LngLatPoint = { lng: number; lat: number };

function interpolateCenter(
  start: LngLat,
  end: LngLat,
  ratio: number,
): LngLat {
  return [
    start[0] + (end[0] - start[0]) * ratio,
    start[1] + (end[1] - start[1]) * ratio,
  ];
}

/**
 * 任意进度都取同一条预生成路径，保证预览与逐帧导出的相机完全一致。
 * 相机采样里程与车辆里程一致，分段轨道只影响空间位置，不影响节奏。
 */
export function sampleFollowCameraCenter(
  cameraPath: FollowCameraPath,
  traveledDistanceKm: number,
): LngLatPoint {
  const targetDistanceKm = clamp(
    traveledDistanceKm,
    0,
    cameraPath.totalDistanceKm,
  );

  if (cameraPath.stations.length === 1) {
    return {
      lng: cameraPath.stations[0].center[0],
      lat: cameraPath.stations[0].center[1],
    };
  }

  let low = 0;
  let high = cameraPath.stations.length - 1;

  while (low < high - 1) {
    const middle = Math.floor((low + high) / 2);
    if (cameraPath.stations[middle].distanceKm <= targetDistanceKm) {
      low = middle;
    } else {
      high = middle;
    }
  }

  const start = cameraPath.stations[low];
  const end = cameraPath.stations[high];
  const segmentDistance = end.distanceKm - start.distanceKm;
  const center = interpolateCenter(
    start.center,
    end.center,
    segmentDistance > 0
      ? (targetDistanceKm - start.distanceKm) / segmentDistance
      : 0,
  );

  return { lng: center[0], lat: center[1] };
}

/**
 * 从 MapLibre 已加载的 DEM 中采样相机轨道高程，再用大窗口平滑。
 * 采样失败（flat 模式或瓦片未加载）返回 null，调用方退回默认地形跟随。
 */
export function buildSmoothedElevationProfile(
  map: { queryTerrainElevation(lngLat: [number, number]): number | null },
  cameraPath: FollowCameraPath,
): number[] | null {
  if (!map.queryTerrainElevation || cameraPath.stations.length < 2) {
    return null;
  }

  const rawElevations = cameraPath.stations.map((station) => {
    const elevation = map.queryTerrainElevation(station.center);
    return typeof elevation === 'number' && Number.isFinite(elevation)
      ? elevation
      : null;
  });

  // 有任何站点缺高程就放弃，保证整条剖面同源一致。
  if (rawElevations.some((value) => value === null)) {
    return null;
  }

  const elevations = rawElevations as number[];
  // 窗口取站点总数的 8%，最少 3 站，保留大尺度山地趋势但压平局部颠簸。
  const radius = clamp(
    Math.round(cameraPath.stations.length * 0.04),
    1,
    Math.floor(cameraPath.stations.length / 4),
  );
  let current = elevations;

  // 两轮居中平均近似高斯低通；端点保持原值，避免首尾高度被邻居拖偏。
  for (let pass = 0; pass < 2; pass += 1) {
    current = current.map((_, index) => {
      if (index === 0 || index === current.length - 1) {
        return current[index];
      }
      const start = Math.max(0, index - radius);
      const end = Math.min(current.length - 1, index + radius);
      let sum = 0;
      for (let sampleIndex = start; sampleIndex <= end; sampleIndex += 1) {
        sum += current[sampleIndex];
      }
      return sum / (end - start + 1);
    });
  }

  return current;
}

/** 按车辆里程在平滑高程剖面上线性插值，与 sampleFollowCameraCenter 同步推进。 */
export function sampleSmoothedElevation(
  cameraPath: FollowCameraPath,
  traveledDistanceKm: number,
): number | null {
  const profile = cameraPath.elevationProfile;
  if (!profile || profile.length !== cameraPath.stations.length) {
    return null;
  }

  const targetDistanceKm = clamp(
    traveledDistanceKm,
    0,
    cameraPath.totalDistanceKm,
  );
  if (cameraPath.stations.length === 1) {
    return profile[0];
  }

  let low = 0;
  let high = cameraPath.stations.length - 1;
  while (low < high - 1) {
    const middle = Math.floor((low + high + 1) / 2);
    if (cameraPath.stations[middle].distanceKm <= targetDistanceKm) {
      low = middle;
    } else {
      high = middle - 1;
    }
  }

  const start = cameraPath.stations[low];
  const end = cameraPath.stations[high];
  const segmentDistance = end.distanceKm - start.distanceKm;
  const ratio = segmentDistance > 0
    ? (targetDistanceKm - start.distanceKm) / segmentDistance
    : 0;
  return profile[low] + (profile[high] - profile[low]) * ratio;
}
