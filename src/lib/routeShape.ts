import * as turf from '@turf/turf';
import type { Place, RouteLine } from '../types';

export type RouteShapeMode = 'navigation' | 'simplified';

export type RouteSimplificationStrength =
  | 'light'
  | 'standard'
  | 'high';

export type CreateDisplayRouteOptions = {
  routeLine: RouteLine;
  places: Place[];
  routeShapeMode: 'navigation' | 'simplified';
  simplificationStrength: RouteSimplificationStrength;
};

type LocalPoint = { x: number; y: number };

type LngLat = [number, number];

const SIMPLIFICATION_CONFIG: Record<
  RouteSimplificationStrength,
  {
    toleranceRatio: number;
    maxToleranceKm: number;
    smoothingRatio: number;
    maxSmoothingKm: number;
  }
> = {
  light: {
    toleranceRatio: 0.00025,
    maxToleranceKm: 0.06,
    smoothingRatio: 0.08,
    maxSmoothingKm: 0.025,
  },
  standard: {
    toleranceRatio: 0.0005,
    maxToleranceKm: 0.12,
    smoothingRatio: 0.15,
    maxSmoothingKm: 0.05,
  },
  high: {
    toleranceRatio: 0.0009,
    maxToleranceKm: 0.22,
    smoothingRatio: 0.2,
    maxSmoothingKm: 0.08,
  },
};

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

function createLocalProjector(coordinates: LngLat[]) {
  const referenceLatitude = coordinates.length > 0
    ? coordinates[Math.floor(coordinates.length / 2)][1]
    : 0;
  const kilometersPerLongitude =
    111.32 * Math.cos((referenceLatitude * Math.PI) / 180);
  const referenceLongitude = coordinates[Math.floor(coordinates.length / 2)][0];

  return {
    toLocal(coordinate: LngLat): LocalPoint {
      return {
        x: (coordinate[0] - referenceLongitude) * kilometersPerLongitude,
        y: coordinate[1] * 110.574,
      };
    },
    toLngLat(point: LocalPoint): LngLat {
      return [
        referenceLongitude + point.x / kilometersPerLongitude,
        point.y / 110.574,
      ];
    },
  };
}

function squaredSegmentDistance(
  point: LocalPoint,
  start: LocalPoint,
  end: LocalPoint,
) {
  const deltaX = end.x - start.x;
  const deltaY = end.y - start.y;
  const denominator = deltaX * deltaX + deltaY * deltaY;

  if (denominator === 0) {
    const dx = point.x - start.x;
    const dy = point.y - start.y;
    return dx * dx + dy * dy;
  }

  const ratio = clamp(
    ((point.x - start.x) * deltaX + (point.y - start.y) * deltaY) /
      denominator,
    0,
    1,
  );
  const projectedX = start.x + deltaX * ratio;
  const projectedY = start.y + deltaY * ratio;
  const dx = point.x - projectedX;
  const dy = point.y - projectedY;

  return dx * dx + dy * dy;
}

/** Ramer-Douglas-Peucker；toleranceKm 直接控制保留弯道的尺度。 */
function simplifyLocalCoordinates(
  coordinates: LocalPoint[],
  toleranceKm: number,
) {
  if (coordinates.length <= 2) {
    return coordinates.slice();
  }

  const keep = new Uint8Array(coordinates.length);
  keep[0] = 1;
  keep[coordinates.length - 1] = 1;
  const toleranceSquared = toleranceKm * toleranceKm;
  const stack: Array<[number, number]> = [[0, coordinates.length - 1]];

  while (stack.length > 0) {
    const [startIndex, endIndex] = stack.pop()!;
    let maxDistanceSquared = 0;
    let maxIndex = startIndex;

    for (let index = startIndex + 1; index < endIndex; index += 1) {
      const distanceSquared = squaredSegmentDistance(
        coordinates[index],
        coordinates[startIndex],
        coordinates[endIndex],
      );

      if (distanceSquared > maxDistanceSquared) {
        maxDistanceSquared = distanceSquared;
        maxIndex = index;
      }
    }

    if (maxDistanceSquared > toleranceSquared) {
      keep[maxIndex] = 1;
      stack.push([startIndex, maxIndex], [maxIndex, endIndex]);
    }
  }

  return coordinates.filter((_, index) => keep[index] === 1);
}

function smoothLocalCoordinates(
  coordinates: LocalPoint[],
  radiusKm: number,
) {
  if (coordinates.length <= 2 || radiusKm <= 0) {
    return coordinates.slice();
  }

  const window = Math.max(1, Math.round(radiusKm * 4));

  return coordinates.map((_, index) => {
    if (index === 0 || index === coordinates.length - 1) {
      return coordinates[index];
    }

    const startIndex = Math.max(0, index - window);
    const endIndex = Math.min(coordinates.length - 1, index + window);
    let x = 0;
    let y = 0;

    for (let neighbor = startIndex; neighbor <= endIndex; neighbor += 1) {
      x += coordinates[neighbor].x;
      y += coordinates[neighbor].y;
    }

    return {
      x: x / (endIndex - startIndex + 1),
      y: y / (endIndex - startIndex + 1),
    };
  });
}

function simplifySegment(
  coordinates: LngLat[],
  toleranceKm: number,
  smoothingWindowKm: number,
): LngLat[] {
  if (coordinates.length <= 2) {
    return coordinates.slice();
  }

  const projector = createLocalProjector(coordinates);
  const localCoordinates = coordinates.map((coordinate) =>
    projector.toLocal(coordinate),
  );
  const simplified = simplifyLocalCoordinates(localCoordinates, toleranceKm);
  const smoothed = smoothLocalCoordinates(simplified, smoothingWindowKm);

  return smoothed.map((point) => projector.toLngLat(point));
}

function getAnchorIndices(routeLine: RouteLine, places: Place[]) {
  const coordinates = routeLine.geometry.coordinates as LngLat[];
  const indices: number[] = [0];
  let searchStart = 0;

  places.forEach((place) => {
    let bestIndex = Math.max(searchStart, coordinates.length - 1);
    let bestDistance = Number.POSITIVE_INFINITY;

    for (
      let index = searchStart;
      index < coordinates.length;
      index += 1
    ) {
      const coordinate = coordinates[index];
      const deltaLng = coordinate[0] - place.lngLat[0];
      const deltaLat = coordinate[1] - place.lngLat[1];
      const distance = deltaLng * deltaLng + deltaLat * deltaLat;

      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    }

    indices.push(Math.max(bestIndex, indices[indices.length - 1]));
    searchStart = indices[indices.length - 1];
  });

  indices[indices.length - 1] = coordinates.length - 1;

  return indices;
}

/**
 * 生成预览、导出、车辆动画共用的展示路线。
 * 导航模式直接使用 OSRM 几何；简化模式保留地点锚点和主要走势。
 */
export function createDisplayRouteLine({
  routeLine,
  places,
  routeShapeMode,
  simplificationStrength,
}: CreateDisplayRouteOptions): RouteLine {
  if (routeShapeMode === 'navigation') {
    return routeLine;
  }

  const rawCoordinates = routeLine.geometry.coordinates as LngLat[];
  if (rawCoordinates.length <= 2) {
    return routeLine;
  }

  const routeLengthKm = turf.length(routeLine, { units: 'kilometers' });
  const config = SIMPLIFICATION_CONFIG[simplificationStrength];
  const toleranceKm = clamp(
    routeLengthKm * config.toleranceRatio,
    0.1,
    config.maxToleranceKm,
  );
  const smoothingWindowKm = clamp(
    toleranceKm * config.smoothingRatio,
    0.1,
    config.maxSmoothingKm,
  );
  const anchors = getAnchorIndices(routeLine, places);
  const coordinates: LngLat[] = [];

  for (let anchorIndex = 0; anchorIndex < anchors.length - 1; anchorIndex += 1) {
    const startIndex = anchors[anchorIndex];
    const endIndex = anchors[anchorIndex + 1];
    const segmentCoordinates = simplifySegment(
      rawCoordinates.slice(startIndex, endIndex + 1),
      toleranceKm,
      smoothingWindowKm,
    );
    const nextCoordinates = anchorIndex === 0
      ? segmentCoordinates
      : segmentCoordinates.slice(1);

    coordinates.push(...nextCoordinates);
  }

  if (coordinates.length < 2) {
    return routeLine;
  }

  return turf.lineString(coordinates, routeLine.properties);
}
