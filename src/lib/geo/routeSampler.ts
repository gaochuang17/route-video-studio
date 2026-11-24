import * as turf from '@turf/turf';
import type { Feature, Point } from 'geojson';
import type { LngLat, RouteLine } from '../../types';

export function createRouteLine(geometry: LngLat[]): RouteLine | null {
  if (geometry.length < 2) {
    return null;
  }

  return turf.lineString(geometry);
}

export function distanceAlongRoute(
  route: RouteLine,
  lngLat: LngLat,
): number {
  const point = turf.point(lngLat);
  const nearest = turf.nearestPointOnLine(route, point);
  const routeStart = turf.point(route.geometry.coordinates[0]);
  const snapped = turf.point(
    nearest.geometry.coordinates as LngLat,
  );
  const slice = turf.lineSlice(routeStart, snapped, route);
  return turf.length(slice, { units: 'kilometers' });
}

export function pointAlongRoute(
  route: RouteLine,
  distanceKm: number,
): Feature<Point> {
  const totalDistance = turf.length(route, { units: 'kilometers' });
  return turf.along(
    route,
    Math.min(totalDistance * 0.999, Math.max(0, distanceKm)),
    { units: 'kilometers' },
  );
}

export type RouteSampler = {
  coordinates: LngLat[];
  cumulativeDistances: number[];
  totalDistanceKm: number;
};

/**
 * 动画每一帧都需要当前点和已走过路线；预先缓存分段里程，
 * 避免每次都让 Turf 重新计算整条路线。
 */
export function createRouteSampler(route: RouteLine): RouteSampler {
  const coordinates = route.geometry.coordinates as LngLat[];
  const cumulativeDistances = [0];

  for (let index = 1; index < coordinates.length; index += 1) {
    const segmentDistance = turf.distance(
      coordinates[index - 1],
      coordinates[index],
      { units: 'kilometers' },
    );
    cumulativeDistances.push(
      cumulativeDistances[index - 1] + segmentDistance,
    );
  }

  return {
    coordinates,
    cumulativeDistances,
    totalDistanceKm: cumulativeDistances[cumulativeDistances.length - 1],
  };
}

/** 屏幕路径模块也按路线里程锚定虚线相位；该函数只供 lib/geo 内部复用。 */
export function locateRouteDistance(
  sampler: RouteSampler,
  distanceKm: number,
): { segmentIndex: number; ratio: number } {
  const targetDistance = Math.min(
    Math.max(0, distanceKm),
    sampler.totalDistanceKm,
  );
  let low = 0;
  let high = sampler.cumulativeDistances.length - 1;

  while (low < high - 1) {
    const middle = Math.floor((low + high) / 2);
    if (sampler.cumulativeDistances[middle] <= targetDistance) {
      low = middle;
    } else {
      high = middle;
    }
  }

  const segmentDistance =
    sampler.cumulativeDistances[high] - sampler.cumulativeDistances[low];
  return {
    segmentIndex: low,
    ratio:
      segmentDistance > 0
        ? (targetDistance - sampler.cumulativeDistances[low]) /
          segmentDistance
        : 0,
  };
}

export function interpolateLngLat(
  start: LngLat,
  end: LngLat,
  ratio: number,
): LngLat {
  return [
    start[0] + (end[0] - start[0]) * ratio,
    start[1] + (end[1] - start[1]) * ratio,
  ];
}

export function sampleRoutePoint(
  sampler: RouteSampler,
  distanceKm: number,
): Feature<Point> {
  const { segmentIndex, ratio } = locateRouteDistance(sampler, distanceKm);
  const coordinate = interpolateLngLat(
    sampler.coordinates[segmentIndex],
    sampler.coordinates[segmentIndex + 1],
    ratio,
  );

  return turf.point(coordinate);
}

export function routeBearingAt(
  sampler: RouteSampler,
  distanceKm: number,
  mapBearing = 0,
): number {
  const currentDistance = Math.max(
    0.000001,
    Math.min(sampler.totalDistanceKm * 0.999, distanceKm),
  );
  const current = sampleRoutePoint(sampler, currentDistance);
  const previous = sampleRoutePoint(
    sampler,
    Math.max(0.000001, currentDistance - 1.5),
  );
  const travelBearing = turf.bearing(
    previous.geometry.coordinates as [number, number],
    current.geometry.coordinates as [number, number],
  );

  return travelBearing - mapBearing;
}

export function partialRouteFromSampler(
  sampler: RouteSampler,
  distanceKm: number,
): RouteLine | null {
  if (distanceKm <= 0.001) {
    return null;
  }

  const targetDistance = Math.min(distanceKm, sampler.totalDistanceKm);
  const { segmentIndex, ratio } = locateRouteDistance(sampler, targetDistance);
  const coordinates = sampler.coordinates.slice(0, segmentIndex + 1);
  coordinates.push(
    interpolateLngLat(
      sampler.coordinates[segmentIndex],
      sampler.coordinates[segmentIndex + 1],
      ratio,
    ),
  );

  return turf.lineString(coordinates);
}

export function bearingAlongRoute(
  route: RouteLine,
  distanceKm: number,
  mapBearing = 0,
): number {
  const totalDistance = turf.length(route, { units: 'kilometers' });
  const currentDistance = Math.max(
    0.000001,
    Math.min(totalDistance * 0.999, distanceKm),
  );
  const previousDistance = Math.max(
    0.000001,
    currentDistance - 1.5,
  );
  const current = pointAlongRoute(route, currentDistance);
  const previous = pointAlongRoute(route, previousDistance);
  const travelBearing = turf.bearing(
    previous.geometry.coordinates as [number, number],
    current.geometry.coordinates as [number, number],
  );

  return travelBearing - mapBearing;
}

export function partialRoute(
  route: RouteLine,
  distanceKm: number,
): RouteLine | null {
  if (distanceKm <= 0.001) {
    return null;
  }

  const totalDistance = turf.length(route, { units: 'kilometers' });
  return turf.lineSliceAlong(
    route,
    0,
    Math.min(totalDistance * 0.999, distanceKm),
    { units: 'kilometers' },
  );
}
