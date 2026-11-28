import * as turf from '@turf/turf';
import type { Feature, LineString } from 'geojson';
import type { LngLat } from '../../types';
import {
  locateRouteDistance,
  type RouteSampler,
} from './routeSampler';
import {
  convertLngLatToMercator,
  filterProjectionJumps,
  getProjectionJumpLimit,
  getProjectionSafeBox,
  interpolateProjectedPoint,
  simplifyProjectedPoints,
} from './screenProjection';

/**
 * 根据路线初始取景估算稳定的地理虚线周期。不能使用当前相机投影长度：
 * 3D 跟随相机会平移和改变透视，当前屏幕长度变化会让虚线相位跟着爬动。
 */
export function routeToDashedPath(
  route: Feature<LineString>,
  sampler: RouteSampler,
  map: any,
  dashLengthKm: number,
  gapLengthKm: number,
): string {
  return routeToPatternedDashedPath(
    route,
    sampler,
    map,
    [dashLengthKm, gapLengthKm],
  );
}

/**
 * 虚线模式永远按路线里程锚定；部分路线也从原点推演相位。
 * 这是 3D 相机下虚线不会“漂移”的关键约束。
 */
export function routeToPatternedDashedPath(
  route: Feature<LineString>,
  sampler: RouteSampler,
  map: any,
  patternKm: number[],
  endDistanceKm = sampler.totalDistanceKm,
): string {
  const projected = route.geometry.coordinates.map((coordinate) =>
    map.project(coordinate as LngLat),
  );
  const safeBox = getProjectionSafeBox(map);
  const pattern = patternKm.filter((length) => length > 0);
  const patternTotal = pattern.reduce((total, length) => total + length, 0);
  const boundaryKm = Math.min(
    sampler.totalDistanceKm,
    Math.max(0, endDistanceKm),
  );

  if (
    projected.length < 2 ||
    sampler.totalDistanceKm <= 0 ||
    pattern.length === 0 ||
    patternTotal <= 0
  ) {
    return '';
  }

  let projectedLength = 0;
  for (let index = 1; index < projected.length; index += 1) {
    projectedLength += Math.hypot(
      projected[index].x - projected[index - 1].x,
      projected[index].y - projected[index - 1].y,
    );
  }

  if (!Number.isFinite(projectedLength) || projectedLength < 1) {
    return '';
  }

  const appendProjectedRange = (startKm: number, endKm: number) => {
    const startPoint = locateRouteDistance(sampler, startKm);
    const endPoint = locateRouteDistance(sampler, endKm);
    const startIndex = startPoint.segmentIndex;
    const endIndex = endPoint.segmentIndex;
    const projectedSegment = [
      interpolateProjectedPoint(
        projected[startIndex],
        projected[startIndex + 1],
        startPoint.ratio,
      ),
    ];

    for (let index = startIndex + 1; index <= endIndex; index += 1) {
      projectedSegment.push(projected[index]);
    }

    projectedSegment.push(
      interpolateProjectedPoint(
        projected[endIndex],
        projected[endIndex + 1],
        endPoint.ratio,
      ),
    );

    // 短虚线段仍然简化端点之间的重复坐标，但端点本身永远是里程锚点。
    // 3D 高倍缩放下投影跳点只做段内过滤，保持外层数组的里程索引对齐。
    const cleanedSegment = filterProjectionJumps(
      simplifyProjectedPoints(projectedSegment, 0.25),
      getProjectionJumpLimit(map),
      safeBox,
    );

    if (cleanedSegment.length < 2) {
      return;
    }

    path += cleanedSegment
      .map((screen, index) => {
        const command = index === 0 ? 'M' : 'L';
        return `${command}${screen.x.toFixed(2)} ${screen.y.toFixed(2)}`;
      })
      .join(' ');
    path += ' ';
  };

  let path = '';
  let startKm = 0;
  let patternIndex = 0;
  let patternPhase = 0;
  // 浮点累加会在整段边界留下极小误差；不吸收它就会生成无数微段。
  const phaseTolerance = patternTotal * Number.EPSILON * 8;

  while (startKm < boundaryKm) {
    if (pattern[patternIndex] - patternPhase <= phaseTolerance) {
      patternIndex = (patternIndex + 1) % pattern.length;
      patternPhase = 0;
      continue;
    }

    if (patternIndex >= pattern.length) {
      patternIndex = 0;
      patternPhase = 0;
    }

    const lengthKm = Math.min(
      pattern[patternIndex] - patternPhase,
      boundaryKm - startKm,
    );
    const endKm = startKm + lengthKm;

    if (patternIndex % 2 === 0 && lengthKm > 0) {
      appendProjectedRange(startKm, endKm);
    }

    // 极端底图投影或异常输入下的最后防线；宁可少画尾段，也不允许主线程崩溃。
    if (path.length > 240000) {
      break;
    }

    patternPhase += lengthKm;

    if (pattern[patternIndex] - patternPhase <= phaseTolerance) {
      patternIndex = (patternIndex + 1) % pattern.length;
      patternPhase = 0;
    }

    startKm = endKm;
  }

  return path.trim();
}

export function createRouteDashPattern(
  route: Feature<LineString>,
  sampler: RouteSampler,
  map: any,
  dashLengthPx: number,
  gapLengthPx: number,
  previewWidth: number,
  previewHeight: number,
): { dashLengthKm: number; gapLengthKm: number } | null {
  const pattern = createRoutePatternLengths(
    route,
    sampler,
    map,
    [dashLengthPx, gapLengthPx],
    previewWidth,
    previewHeight,
  );

  if (!pattern) {
    return null;
  }

  return { dashLengthKm: pattern[0], gapLengthKm: pattern[1] };
}

export function createRoutePatternLengths(
  route: Feature<LineString>,
  sampler: RouteSampler,
  map: any,
  patternPx: number[],
  previewWidth: number,
  previewHeight: number,
): number[] | null {
  if (
    sampler.totalDistanceKm <= 0 ||
    previewWidth < 1 ||
    previewHeight < 1 ||
    patternPx.length === 0
  ) {
    return null;
  }

  // 用路线自身的包围盒估算“全景取景缩放”，不包含参考城市，
  // 这样打开/关闭周边城市不会改变虚线密度。
  const overviewCamera = map.cameraForBounds(turf.bbox(route), {
    padding: {
      top: previewHeight * 0.148,
      right: previewWidth * 0.0677,
      bottom: previewHeight * 0.125,
      left: previewWidth * 0.0625,
    },
    bearing: 0,
    pitch: 0,
  });
  const overviewZoom = overviewCamera?.zoom;

  if (!Number.isFinite(overviewZoom)) {
    return null;
  }

  const mercatorPathLength = route.geometry.coordinates.reduce(
    (length, coordinate, index) => {
      if (index === 0) {
        return length;
      }

      const start = convertLngLatToMercator(
        route.geometry.coordinates[index - 1] as LngLat,
      );
      const end = convertLngLatToMercator(coordinate as LngLat);
      return length + Math.hypot(end.x - start.x, end.y - start.y);
    },
    0,
  );
  const overviewProjectedLength =
    mercatorPathLength * 512 * 2 ** overviewZoom;

  if (!Number.isFinite(overviewProjectedLength) || overviewProjectedLength < 1) {
    return null;
  }

  const kilometersPerPixel =
    sampler.totalDistanceKm / overviewProjectedLength;

  const patternKm = patternPx.map(
    (lengthPx) => lengthPx * kilometersPerPixel,
  );
  const patternTotalKm = patternKm.reduce(
    (total, length) => total + length,
    0,
  );

  // 长途路线按屏幕密度会生成上千个离散段，SVG 更新会阻塞主线程。
  // 保持图案比例不变，只放大整组周期；相位仍沿路线里程锚定。
  const minimumPatternTotalKm = sampler.totalDistanceKm / 64;
  const scale =
    patternTotalKm > 0 && patternTotalKm < minimumPatternTotalKm
      ? minimumPatternTotalKm / patternTotalKm
      : 1;

  return patternKm.map((lengthKm) =>
    Math.max(0.0001, lengthKm * scale),
  );
}
