import type { Feature, LineString } from 'geojson';
import type { LngLat } from '../../types';
import {
  filterProjectionJumps,
  getProjectionJumpLimit,
  getProjectionSafeBox,
  simplifyProjectedPoints,
} from './screenProjection';

export function routeToPath(route: Feature<LineString>, map: any): string {
  const projected = filterProjectionJumps(
    route.geometry.coordinates.map((coordinate) =>
      map.project(coordinate as LngLat),
    ),
    getProjectionJumpLimit(map),
    getProjectionSafeBox(map),
  );
  // 高精度 OSRM 折线会产生数万字符 path；屏幕坐标简化可以明显降低更新成本。
  const simplified = simplifyProjectedPoints(projected, 0.6);

  return simplified
    .map((screen, index) => {
      return `${index === 0 ? 'M' : 'L'}${screen.x.toFixed(2)} ${screen.y.toFixed(2)}`;
    })
    .join(' ');
}

/** 把已行驶折线切成屏幕路径片段，用于沿线渐变或彗星尾。 */
export function routeToSegmentedPaths(
  route: Feature<LineString>,
  map: any,
  segmentCount: number,
): string[] {
  const projected = simplifyProjectedPoints(
    filterProjectionJumps(
      route.geometry.coordinates.map((coordinate) =>
        map.project(coordinate as LngLat),
      ),
      getProjectionJumpLimit(map),
      getProjectionSafeBox(map),
    ),
    0.6,
  );
  const count = Math.max(2, Math.min(28, segmentCount));

  if (projected.length < 2) {
    return [];
  }

  return Array.from({ length: count }, (_, index) => {
    const start = Math.floor((projected.length - 1) * index / count);
    const end = Math.floor((projected.length - 1) * (index + 1) / count) + 1;
    const points = projected.slice(start, Math.max(start + 2, end));

    return points
      .map((screen, pointIndex) => {
        return `${pointIndex === 0 ? 'M' : 'L'}${screen.x.toFixed(2)} ${screen.y.toFixed(2)}`;
      })
      .join(' ');
  }).filter(Boolean);
}
