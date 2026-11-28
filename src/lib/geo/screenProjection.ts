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

export type ProjectionSafeBox = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

const INFINITE_SAFE_BOX: ProjectionSafeBox = {
  minX: Number.NEGATIVE_INFINITY,
  minY: Number.NEGATIVE_INFINITY,
  maxX: Number.POSITIVE_INFINITY,
  maxY: Number.POSITIVE_INFINITY,
};

export function getProjectionSafeBox(map: any): ProjectionSafeBox {
  const canvas = map?.getCanvas?.();
  const width = Number(canvas?.width);
  const height = Number(canvas?.height);

  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return INFINITE_SAFE_BOX;
  }

  // 镜头中线为画布中心，四周放宽 75%：可见路线完整保留，
  // 近距离穿过相机平面的极端投影（可达画布数十倍）会被剔除。
  const marginX = width * 0.75;
  const marginY = height * 0.75;

  return {
    minX: width / 2 - marginX,
    minY: height / 2 - marginY,
    maxX: width / 2 + marginX,
    maxY: height / 2 + marginY,
  };
}

/**
 * 3D 相机高倍缩放时，相机后方的远端路线点会被透视投影镜像或放大到屏幕之外，
 * 在折线里形成距离异常的“跳点”。
 *
 * 处理策略：
 * 1. 丢弃非有限坐标与安全框之外的极端投影；
 * 2. 按跳变阈值把剩余点切成若干连续段；
 * 3. 只保留最后一段——它包含折线终点（已行驶路径的车辆当前位置、
 *    全路线的目的地方向），桥接直线和相机后方的镜像段都会被丢弃。
 */
export function filterProjectionJumps(
  points: Array<{ x: number; y: number }>,
  maxJumpPx: number,
  safeBox: ProjectionSafeBox = INFINITE_SAFE_BOX,
): Array<{ x: number; y: number }> {
  const safePoints = points.filter(
    (point) =>
      Number.isFinite(point.x) &&
      Number.isFinite(point.y) &&
      point.x >= safeBox.minX &&
      point.x <= safeBox.maxX &&
      point.y >= safeBox.minY &&
      point.y <= safeBox.maxY,
  );

  if (safePoints.length <= 2) {
    return safePoints;
  }

  let currentRun: Array<{ x: number; y: number }> = [];
  let lastRun: Array<{ x: number; y: number }> = [];

  for (let index = 0; index < safePoints.length; index += 1) {
    const point = safePoints[index];
    const previous = currentRun[currentRun.length - 1];
    const jump = previous
      ? Math.hypot(point.x - previous.x, point.y - previous.y)
      : 0;

    if (previous && jump > maxJumpPx) {
      if (currentRun.length >= 2) {
        lastRun = currentRun;
      }

      currentRun = [point];
      continue;
    }

    currentRun.push(point);
  }

  if (currentRun.length >= 2) {
    lastRun = currentRun;
  }

  return lastRun;
}

export function getProjectionJumpLimit(map: any): number {
  const canvas = map?.getCanvas?.();
  const width = Number(canvas?.width);
  const height = Number(canvas?.height);

  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0
  ) {
    return 24000;
  }

  return Math.max(width, height) * 2 + 2000;
}
