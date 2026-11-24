import type { LngLat } from '../../types';

export function convertLngLatToMercator(lngLat: LngLat): { x: number; y: number } {
  const [lng, latitude] = lngLat;
  const boundedLatitude = Math.max(
    -85.05112878,
    Math.min(85.05112878, latitude),
  );
  const latitudeRadians = (boundedLatitude * Math.PI) / 180;
  const y = 0.5 - Math.log(
    (1 + Math.sin(latitudeRadians)) /
    (1 - Math.sin(latitudeRadians)),
  ) / (4 * Math.PI);

  return {
    x: (lng + 180) / 360,
    y,
  };
}

export function interpolateProjectedPoint(
  start: { x: number; y: number },
  end: { x: number; y: number },
  ratio: number,
): { x: number; y: number } {
  return {
    x: start.x + (end.x - start.x) * ratio,
    y: start.y + (end.y - start.y) * ratio,
  };
}

function squaredSegmentDistance(
  point: { x: number; y: number },
  start: { x: number; y: number },
  end: { x: number; y: number },
): number {
  let x = end.x;
  let y = end.y;
  const deltaX = x - start.x;
  const deltaY = y - start.y;

  if (deltaX !== 0 || deltaY !== 0) {
    const progress =
      ((point.x - start.x) * deltaX + (point.y - start.y) * deltaY) /
      (deltaX * deltaX + deltaY * deltaY);

    if (progress > 1) {
      x = start.x + deltaX;
      y = start.y + deltaY;
    } else if (progress > 0) {
      x = start.x + deltaX * progress;
      y = start.y + deltaY * progress;
    }
  }

  const offsetX = point.x - x;
  const offsetY = point.y - y;
  return offsetX * offsetX + offsetY * offsetY;
}

export function simplifyProjectedPoints(
  points: Array<{ x: number; y: number }>,
  tolerancePx: number,
): Array<{ x: number; y: number }> {
  if (points.length <= 2) {
    return points;
  }

  const toleranceSquared = tolerancePx * tolerancePx;
  const keep = new Array<boolean>(points.length).fill(false);
  keep[0] = true;
  keep[points.length - 1] = true;
  const stack: Array<[number, number]> = [[0, points.length - 1]];

  while (stack.length > 0) {
    const [firstIndex, lastIndex] = stack.pop()!;
    let maxDistanceSquared = 0;
    let splitIndex = firstIndex;

    for (let index = firstIndex + 1; index < lastIndex; index += 1) {
      const distanceSquared = squaredSegmentDistance(
        points[index],
        points[firstIndex],
        points[lastIndex],
      );

      if (distanceSquared > maxDistanceSquared) {
        maxDistanceSquared = distanceSquared;
        splitIndex = index;
      }
    }

    if (maxDistanceSquared > toleranceSquared) {
      keep[splitIndex] = true;
      stack.push([firstIndex, splitIndex], [splitIndex, lastIndex]);
    }
  }

  return points.filter((_, index) => keep[index]);
}
