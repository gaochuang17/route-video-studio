import maplibregl from 'maplibre-gl';
import {
  createRoutePatternLengths,
  partialRouteFromSampler,
  routeBearingAt,
  routeToPath,
  routeToPatternedDashedPath,
  routeToSegmentedPaths,
  sampleRoutePoint,
} from '../geo';
import type { ExportSnapshot } from '../exportSnapshot';
import {
  getRouteDashPattern,
  interpolateRouteColor,
} from '../routeAppearance';
import type { ResolvedRouteAppearance } from '../../types';
import { withAlpha } from './canvasUtils';
import type { RouteSampler } from '../geo';
import type { RendererAssets } from './types';
import { projectToScreen } from '../geo/screenProjection';

export function drawRouteAndVehicle(
  context: CanvasRenderingContext2D,
  map: maplibregl.Map,
  snapshot: ExportSnapshot,
  assets: RendererAssets,
  routeTheme: ResolvedRouteAppearance,
  sampler: RouteSampler,
  traveledDistanceKm: number,
  travelProgress: number,
  width: number,
  height: number,
) {
  const scaleFactor = width / 1080;
  const plannedPattern = getRouteDashPattern(routeTheme.planned)
    .map((length) => length * scaleFactor);
  const plannedPatternKm = plannedPattern.length
    ? createRoutePatternLengths(
      snapshot.routeLine,
      sampler,
      map,
      plannedPattern,
      width,
      height,
    )
    : null;
  const plannedPath = plannedPatternKm
    ? routeToPatternedDashedPath(snapshot.routeLine, sampler, map, plannedPatternKm)
    : routeToPath(snapshot.routeLine, map);

  if (routeTheme.planned.enabled && plannedPath) {
    context.save();
    context.lineWidth = routeTheme.planned.width * scaleFactor;
    context.lineCap = routeTheme.planned.roundCap ? 'round' : 'butt';
    context.lineJoin = 'round';
    context.strokeStyle = withAlpha(
      routeTheme.planned.color,
      routeTheme.planned.opacity,
    );
    context.stroke(new Path2D(plannedPath));
    context.restore();
  }

  const traveledLine = travelProgress > 0.002
    ? partialRouteFromSampler(sampler, traveledDistanceKm)
    : null;

  if (!traveledLine || !routeTheme.traveled.enabled) {
    return;
  }

  const traveledPath = routeToPath(traveledLine, map);
  const traveledPattern = getRouteDashPattern(routeTheme.traveled)
    .map((length) => length * scaleFactor);
  const traveledPatternKm = traveledPattern.length
    ? createRoutePatternLengths(
      snapshot.routeLine,
      sampler,
      map,
      traveledPattern,
      width,
      height,
    )
    : null;
  const dashedTraveledPath = traveledPatternKm
    ? routeToPatternedDashedPath(
      traveledLine,
      sampler,
      map,
      traveledPatternKm,
      traveledDistanceKm,
    )
    : '';
  const renderedTraveledPath = routeTheme.traveled.lineStyle === 'solid'
    ? traveledPath
    : dashedTraveledPath;

  if (
    routeTheme.effects.glowEnabled &&
    routeTheme.effects.glowWidth > 0
  ) {
    context.save();
    context.filter = routeTheme.effects.glowBlur > 0
      ? `blur(${routeTheme.effects.glowBlur * scaleFactor}px)`
      : 'none';
    context.lineWidth = routeTheme.effects.glowWidth * scaleFactor;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.strokeStyle = withAlpha(
      routeTheme.effects.glowColor,
      routeTheme.effects.glowOpacity,
    );
    context.stroke(new Path2D(traveledPath));
    context.restore();
  }

  if (!renderedTraveledPath) {
    return;
  }

  context.save();
  context.lineCap = routeTheme.traveled.roundCap ? 'round' : 'butt';
  context.lineJoin = 'round';

  if (routeTheme.effects.edgeEnabled) {
    context.lineWidth = routeTheme.effects.edgeWidth * scaleFactor;
    context.strokeStyle = withAlpha(
      routeTheme.effects.edgeColor,
      routeTheme.effects.edgeOpacity,
    );
    context.stroke(new Path2D(renderedTraveledPath));
  }

  if (routeTheme.traveled.colorMode === 'solid') {
    context.lineWidth = routeTheme.traveled.width * scaleFactor;
    context.strokeStyle = withAlpha(
      routeTheme.traveled.color,
      routeTheme.traveled.opacity,
    );
    context.stroke(new Path2D(renderedTraveledPath));
  } else {
    const segments = routeToSegmentedPaths(traveledLine, map, 24);
    segments.forEach((segmentPath, index) => {
      const ratio = index / Math.max(1, segments.length - 1);
      const cometProgress = 0.08 + ratio * 0.92;
      context.lineWidth = routeTheme.traveled.width *
        (routeTheme.traveled.colorMode === 'comet'
          ? 0.42 + cometProgress * 0.58
          : 1) * scaleFactor;
      context.strokeStyle = routeTheme.traveled.colorMode === 'gradient'
        ? interpolateRouteColor(
          routeTheme.traveled.tailColor,
          routeTheme.traveled.color,
          ratio,
        )
        : withAlpha(
          interpolateRouteColor(
            routeTheme.traveled.tailColor,
            routeTheme.traveled.color,
            ratio,
          ),
          cometProgress * routeTheme.traveled.opacity,
        );
      context.stroke(new Path2D(segmentPath));
    });
  }
  context.restore();

  if (snapshot.vehicleIcon === 'none') {
    return;
  }

  const currentPoint = sampleRoutePoint(sampler, traveledDistanceKm);
  const screen = projectToScreen(
    map,
    currentPoint.geometry.coordinates as [number, number],
  );
  if (
    !screen.inFront ||
    !Number.isFinite(screen.x) ||
    !Number.isFinite(screen.y)
  ) {
    return;
  }
  const bearing = routeBearingAt(sampler, traveledDistanceKm) - map.getBearing();
  const image = assets.vehicleImages.get(snapshot.vehicleIcon);

  if (!image) {
    return;
  }

  const vehicleWidth = 22 * scaleFactor;
  const vehicleHeight = 39 * scaleFactor;
  context.save();
  context.translate(screen.x, screen.y);
  context.rotate((bearing * Math.PI) / 180);
  context.shadowColor = 'rgba(15, 30, 45, 0.30)';
  context.shadowBlur = 9 * scaleFactor;
  context.shadowOffsetY = 5 * scaleFactor;
  context.drawImage(
    image,
    -vehicleWidth / 2,
    -vehicleHeight / 2,
    vehicleWidth,
    vehicleHeight,
  );
  context.restore();
}
