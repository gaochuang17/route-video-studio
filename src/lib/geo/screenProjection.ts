import type { LngLat } from '../../types';

export type ProjectedScreenPoint = {
  x: number;
  y: number;
  /** False when the location is behind the perspective camera. */
  inFront: boolean;
};

type PointLike = {
  x: number;
  y: number;
};

type TerrainLike = {
  getElevationForLngLatZoom?: (
    // MapLibre's public LngLat class is structurally stricter than the plain
    // object accepted by its runtime conversion helpers.
    lngLat: any,
    zoom: number,
  ) => number;
};

type TransformLike = {
  tileZoom: number;
  worldSize: number;
  pixelMatrix?: ArrayLike<number>;
  pixelMatrix3D?: ArrayLike<number>;
  locationCoordinate: (
    lngLat: any,
  ) => { x: number; y: number };
};

type ProjectionMapLike = {
  project: (lngLat: [number, number]) => { x: number; y: number };
  terrain?: TerrainLike;
  transform?: TransformLike;
};

export function projectToScreen(
  map: ProjectionMapLike,
  coordinates: [number, number],
): ProjectedScreenPoint {
  const fallback = map.project(coordinates);
  const transform = map.transform;

  if (
    !Number.isFinite(fallback.x) ||
    !Number.isFinite(fallback.y)
  ) {
    return {
      x: fallback.x,
      y: fallback.y,
      inFront: false,
    };
  }

  if (
    !transform?.locationCoordinate ||
    !Number.isFinite(transform.worldSize) ||
    transform.worldSize <= 0
  ) {
    return {
      x: fallback.x,
      y: fallback.y,
      inFront: true,
    };
  }

  try {
    const terrain = map.terrain;
    const matrix = terrain
      ? transform.pixelMatrix3D
      : transform.pixelMatrix;

    if (!matrix || matrix.length !== 16) {
      return {
        x: fallback.x,
        y: fallback.y,
        inFront: true,
      };
    }

    const coordinate = transform.locationCoordinate({
      lng: coordinates[0],
      lat: coordinates[1],
    });
    const elevation = terrain?.getElevationForLngLatZoom
      ? terrain.getElevationForLngLatZoom(
        { lng: coordinates[0], lat: coordinates[1] },
        transform.tileZoom,
      )
      : 0;
    const worldX = coordinate.x * transform.worldSize;
    const worldY = coordinate.y * transform.worldSize;

    // GL matrices are column-major: [x, y, z, w] = matrix * [px, py, m, 1].
    const clipX = matrix[0] * worldX +
      matrix[4] * worldY +
      matrix[8] * elevation +
      matrix[12];
    const clipY = matrix[1] * worldX +
      matrix[5] * worldY +
      matrix[9] * elevation +
      matrix[13];
    const clipW = matrix[3] * worldX +
      matrix[7] * worldY +
      matrix[11] * elevation +
      matrix[15];

    return {
      x: clipX / clipW,
      y: clipY / clipW,
      inFront: clipW > 1e-6,
    };
  } catch {
    return {
      x: fallback.x,
      y: fallback.y,
      inFront: true,
    };
  }
}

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

export function simplifyProjectedPoints<TypePoint extends PointLike>(
  points: Array<TypePoint>,
  tolerancePx: number,
): Array<TypePoint> {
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
  // map.project() returns CSS pixels; canvas.width is the device-pixel buffer.
  const width = Number(canvas?.clientWidth);
  const height = Number(canvas?.clientHeight);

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
 * 处理策略：先丢弃相机后方、非有限和安全框外的投影，
 * 再按跳变阈值拆成多条互不桥接的连续路径。
 */
export function splitProjectionRuns(
  points: Array<ProjectedScreenPoint>,
  maxJumpPx: number,
  safeBox: ProjectionSafeBox = INFINITE_SAFE_BOX,
): Array<Array<ProjectedScreenPoint>> {
  const safePoints = points.filter(
    (point) =>
      Number.isFinite(point.x) &&
      Number.isFinite(point.y) &&
      point.inFront &&
      point.x >= safeBox.minX &&
      point.x <= safeBox.maxX &&
      point.y >= safeBox.minY &&
      point.y <= safeBox.maxY,
  );

  const runs: Array<Array<ProjectedScreenPoint>> = [];
  let currentRun: Array<ProjectedScreenPoint> = [];

  const endRun = () => {
    if (currentRun.length >= 2) {
      runs.push(currentRun);
    }
    currentRun = [];
  };

  for (let index = 0; index < safePoints.length; index += 1) {
    const point = safePoints[index];
    const previous = currentRun[currentRun.length - 1];
    const jump = previous
      ? Math.hypot(point.x - previous.x, point.y - previous.y)
      : 0;

    if (previous && jump > maxJumpPx) {
      endRun();
      currentRun = [point];
      continue;
    }

    currentRun.push(point);
  }

  endRun();
  return runs.filter((run) => run.length >= 2);
}

export function filterProjectionJumps(
  points: Array<ProjectedScreenPoint>,
  maxJumpPx: number,
  safeBox: ProjectionSafeBox = INFINITE_SAFE_BOX,
): Array<ProjectedScreenPoint> {
  return splitProjectionRuns(points, maxJumpPx, safeBox).at(-1) ?? [];
}

export function projectionRunsToPath(
  runs: Array<Array<ProjectedScreenPoint>>,
): string {
  return runs
    .map((run) => run
      .map((screen, index) => {
        const command = index === 0 ? 'M' : 'L';
        return `${command}${screen.x.toFixed(2)} ${screen.y.toFixed(2)}`;
      })
      .join(' '))
    .join(' ');
}

export function getProjectionJumpLimit(map: any): number {
  const canvas = map?.getCanvas?.();
  const width = Number(canvas?.clientWidth);
  const height = Number(canvas?.clientHeight);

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
