import type { Feature, LineString } from 'geojson';
import type { LngLat } from '../../types';
import {
  projectToScreen,
  projectionRunsToPath,
  getProjectionJumpLimit,
  getProjectionSafeBox,
  simplifyProjectedPoints,
  splitProjectionRuns,
  type ProjectedScreenPoint,
} from './screenProjection';

export function routeToPath(route: Feature<LineString>, map: any): string {
  const projected = route.geometry.coordinates.map((coordinate) =>
    projectToScreen(map, coordinate as LngLat),
  );
  const runs = splitProjectionRuns(
    projected,
    getProjectionJumpLimit(map),
    getProjectionSafeBox(map),
  );
  const simplifiedRuns = runs.map((run) =>
    simplifyProjectedPoints(run, 0.6)
  );

  return projectionRunsToPath(simplifiedRuns);
}

/** 把已行驶折线切成屏幕路径片段，用于沿线渐变或彗星尾。 */
export function routeToSegmentedPaths(
  route: Feature<LineString>,
  map: any,
  segmentCount: number,
): string[] {
  const count = Math.max(2, Math.min(28, segmentCount));
  const projected = route.geometry.coordinates.map((coordinate) =>
    projectToScreen(map, coordinate as LngLat),
  );
  const runs = splitProjectionRuns(
    projected,
    getProjectionJumpLimit(map),
    getProjectionSafeBox(map),
  ).map((run) => simplifyProjectedPoints(run, 0.6));
  const flatRuns = runs.flatMap((run) =>
    run.map((screen, screenIndex) => ({
      screen,
      runStart: screenIndex === 0,
    }))
  );

  if (flatRuns.length < 2) {
    return [];
  }

  return Array.from({ length: count }, (_, index) => {
    const start = Math.floor(flatRuns.length * index / count);
    const end = Math.min(
      flatRuns.length,
      Math.max(start + 2, Math.floor(flatRuns.length * (index + 1) / count) + 1),
    );
    let currentRun: Array<ProjectedScreenPoint> = [];
    const chunkPaths: Array<Array<ProjectedScreenPoint>> = [];

    flatRuns.slice(start, end).forEach((item) => {
      if (item.runStart && currentRun.length >= 2) {
        chunkPaths.push(currentRun);
        currentRun = [];
      }
      currentRun.push(item.screen);
    });

    if (currentRun.length >= 2) {
      chunkPaths.push(currentRun);
    }

    return projectionRunsToPath(chunkPaths);
  }).filter(Boolean);
}
