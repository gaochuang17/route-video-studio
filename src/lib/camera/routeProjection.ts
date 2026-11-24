import type { LngLat } from '../../types';
import type { RouteSampler } from '../geo/routeSampler';

export type LocalKmPoint = { x: number; y: number };
export type RouteReference = { lng: number; lat: number };
export type ProjectedRouteFrame = {
  distanceKm: number;
  crossTrackKm: number;
};

export function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

export function convertLngLatToMercator(lngLat: LngLat) {
  const [lng, latitude] = lngLat;
  const boundedLatitude = clamp(latitude, -85.05112878, 85.05112878);
  const latitudeRadians = (boundedLatitude * Math.PI) / 180;

  return {
    x: (lng + 180) / 360,
    y:
      0.5 -
      Math.log((1 + Math.sin(latitudeRadians)) / (1 - Math.sin(latitudeRadians))) /
      (4 * Math.PI),
  };
}

/**
 * 用 Mercator 路径长度与路线包围盒对角线的比值估算弯曲度。
 * 这个值只决定相机平滑窗口，不参与路线绘制，因此不会改变真实导航路线。
 */
export function calculateRouteSinuosity(sampler: RouteSampler) {
  let mercatorLength = 0;
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  sampler.coordinates.forEach((coordinate, index) => {
    const mercator = convertLngLatToMercator(coordinate);
    minX = Math.min(minX, mercator.x);
    maxX = Math.max(maxX, mercator.x);
    minY = Math.min(minY, mercator.y);
    maxY = Math.max(maxY, mercator.y);

    if (index > 0) {
      const previous = convertLngLatToMercator(sampler.coordinates[index - 1]);
      mercatorLength += Math.hypot(
        mercator.x - previous.x,
        mercator.y - previous.y,
      );
    }
  });

  const boundingDiagonal = Math.hypot(maxX - minX, maxY - minY);

  if (!Number.isFinite(mercatorLength) || boundingDiagonal <= 0) {
    return 1;
  }

  return clamp(mercatorLength / boundingDiagonal, 1, 2.5);
}

export function getMetersPerPixel(latitude: number, zoom: number) {
  const latitudeRadians = (clamp(latitude, -85, 85) * Math.PI) / 180;
  return (156543.03392 * Math.cos(latitudeRadians)) / 2 ** zoom;
}

export function createRouteReference(sampler: RouteSampler): RouteReference {
  const middle = sampler.coordinates[
    Math.floor(sampler.coordinates.length / 2)
  ];

  return { lng: middle[0], lat: middle[1] };
}

/** 用局部等距坐标表示横向偏移，避免直接用经纬度导致纬度方向比例失真。 */
export function lngLatToLocalKm(
  lngLat: LngLat,
  reference: RouteReference,
): LocalKmPoint {
  const latitudeRadians = (reference.lat * Math.PI) / 180;

  return {
    x: (lngLat[0] - reference.lng) * 111.32 * Math.cos(latitudeRadians),
    y: (lngLat[1] - reference.lat) * 110.574,
  };
}

export function localKmToLngLat(
  point: LocalKmPoint,
  reference: RouteReference,
): LngLat {
  const latitudeRadians = (reference.lat * Math.PI) / 180;

  return [
    reference.lng + point.x / (111.32 * Math.cos(latitudeRadians)),
    reference.lat + point.y / 110.574,
  ];
}

export function findCoordinateIndex(sampler: RouteSampler, distanceKm: number) {
  const targetDistanceKm = clamp(
    distanceKm,
    0,
    sampler.totalDistanceKm,
  );
  let low = 0;
  let high = sampler.cumulativeDistances.length - 1;

  while (low < high - 1) {
    const middle = Math.floor((low + high) / 2);
    if (sampler.cumulativeDistances[middle] <= targetDistanceKm) {
      low = middle;
    } else {
      high = middle;
    }
  }

  return low;
}

/**
 * 只在当前路线附近找投影点。全局最近点会把回头弯的另一支误当成最近路，
 * 导致横向偏移符号和数量跳变；这是弯路镜头晃动的常见来源。
 */
export function projectToRouteWindow(
  sampler: RouteSampler,
  center: LngLat,
  routeDistanceKm: number,
  searchRadiusKm: number,
  reference: RouteReference,
): ProjectedRouteFrame {
  const startIndex = findCoordinateIndex(
    sampler,
    Math.max(0, routeDistanceKm - searchRadiusKm),
  );
  const endIndex = findCoordinateIndex(
    sampler,
    Math.min(sampler.totalDistanceKm, routeDistanceKm + searchRadiusKm),
  );
  const point = lngLatToLocalKm(center, reference);
  let best: ProjectedRouteFrame | null = null;
  let bestDistanceKm = Number.POSITIVE_INFINITY;

  for (let index = startIndex; index < Math.min(endIndex, sampler.coordinates.length - 1); index += 1) {
    const start = lngLatToLocalKm(sampler.coordinates[index], reference);
    const end = lngLatToLocalKm(sampler.coordinates[index + 1], reference);
    const vectorX = end.x - start.x;
    const vectorY = end.y - start.y;
    const vectorLength = Math.hypot(vectorX, vectorY);
    const ratio = vectorLength > 0
      ? clamp(
        ((point.x - start.x) * vectorX + (point.y - start.y) * vectorY) /
          (vectorLength * vectorLength),
        0,
        1,
      )
      : 0;
    const projectedX = start.x + vectorX * ratio;
    const projectedY = start.y + vectorY * ratio;
    const distanceToSegment = Math.hypot(
      point.x - projectedX,
      point.y - projectedY,
    );

    if (distanceToSegment < bestDistanceKm) {
      bestDistanceKm = distanceToSegment;
      // 叉积用未归一化向量计算，除以长度后得到带符号横向距离。
      const signedCrossTrackKm =
        vectorLength > 0
          ? (vectorX * (point.y - start.y) -
            vectorY * (point.x - start.x)) / vectorLength
          : 0;
      best = {
        distanceKm:
          sampler.cumulativeDistances[index] +
          (sampler.cumulativeDistances[index + 1] -
            sampler.cumulativeDistances[index]) * ratio,
        crossTrackKm: signedCrossTrackKm,
      };
    }
  }

  if (!best) {
    return {
      distanceKm: routeDistanceKm,
      crossTrackKm: 0,
    };
  }

  return best;
}
