import maplibregl from 'maplibre-gl';
import { easeOutCubic } from '../animation';
import { distanceAlongRoute, sampleRoutePoint } from '../geo';
import { resolveLabelTheme } from '../labelThemes';
import type { ExportSnapshot } from '../exportSnapshot';
import { chooseLabelPlacement, drawRoundRect, withAlpha } from './canvasUtils';
import { LABEL_GAP } from './types';
import type { RouteSampler } from '../geo';
import type {
  RendererAssets,
  StopScreenPosition,
} from './types';
import { projectToScreen } from '../geo/screenProjection';

export function createStopPositions(
  map: maplibregl.Map,
  snapshot: ExportSnapshot,
  sampler: RouteSampler,
  width: number,
  height: number,
): StopScreenPosition[] {
  const scaleFactor = width / 1080;
  const routePoints = (snapshot.routeLine.geometry.coordinates as [number, number][])
    .map((coordinates) => projectToScreen(map, coordinates))
    .filter((point) =>
      point.inFront &&
      Number.isFinite(point.x) &&
      Number.isFinite(point.y)
    );

  return snapshot.places.map((place) => {
    const alongKm = distanceAlongRoute(snapshot.routeLine, place.lngLat);
    const routePoint = sampleRoutePoint(sampler, alongKm);
    const screen = projectToScreen(
      map,
      routePoint.geometry.coordinates as [number, number],
    );
    const estimatedWidth = place.name.length * 12 * scaleFactor + 42 * scaleFactor;
    const estimatedHeight = 38 * scaleFactor;

    return {
      place,
      alongKm,
      screen,
      inFront: screen.inFront,
      placement: place.labelPlacement ?? chooseLabelPlacement(
        screen,
        routePoints,
        width,
        height,
        estimatedWidth,
        estimatedHeight,
        LABEL_GAP * scaleFactor,
      ),
      progressRatio: sampler.totalDistanceKm > 0
        ? alongKm / sampler.totalDistanceKm
        : 0,
    };
  });
}

export function drawStopMarkers(
  context: CanvasRenderingContext2D,
  snapshot: ExportSnapshot,
  assets: RendererAssets,
  stopPositions: StopScreenPosition[],
  width: number,
) {
  const scaleFactor = width / 1080;

  context.save();
  stopPositions.forEach((stop, index) => {
    if (!stop.inFront) {
      return;
    }

    const markerStyle = stop.place.markerStyle ?? snapshot.markerStyle;

    if (markerStyle === 'dot') {
      const diameter = 16 * scaleFactor;
      context.save();
      context.shadowColor = 'rgba(22, 38, 16, 0.28)';
      context.shadowBlur = 8 * scaleFactor;
      context.shadowOffsetY = 3 * scaleFactor;
      context.fillStyle = 'rgba(255, 255, 255, 0.96)';
      context.beginPath();
      context.arc(stop.screen.x, stop.screen.y, diameter / 2, 0, Math.PI * 2);
      context.fill();
      context.restore();

      context.fillStyle = '#000000';
      context.beginPath();
      context.arc(stop.screen.x, stop.screen.y, diameter * 0.203, 0, Math.PI * 2);
      context.fill();
      return;
    }

    const image = assets.markerImages.get(`${markerStyle}-${index + 1}`);
    if (!image) {
      return;
    }

    const size = 20.5 * scaleFactor;
    let left = stop.screen.x - size / 2;
    let top = stop.screen.y - size / 2;
    if (markerStyle === 'pin') {
      top = stop.screen.y - size * 0.938;
    } else if (markerStyle === 'flag') {
      left = stop.screen.x - size * 0.292;
      top = stop.screen.y - size * 0.884;
    }

    context.save();
    context.shadowColor = 'rgba(22, 38, 16, 0.28)';
    context.shadowBlur = 8 * scaleFactor;
    context.shadowOffsetY = 3 * scaleFactor;
    context.drawImage(image, left, top, size, size);
    context.restore();
  });
  context.restore();
}

export function drawStopLabels(
  context: CanvasRenderingContext2D,
  snapshot: ExportSnapshot,
  stopPositions: StopScreenPosition[],
  travelProgress: number,
  elapsedSeconds: number,
  width: number,
) {
  const scaleFactor = width / 1080;
  const labelTheme = resolveLabelTheme('bubble', snapshot.labelAppearance);
  const labelOpacity = Math.min(
    1,
    Math.max(0, (elapsedSeconds - 0.05) / 0.2167),
  );

  context.save();
  context.textAlign = 'center';
  context.textBaseline = 'middle';

  stopPositions.forEach((stop, index) => {
    if (!stop.inFront) {
      return;
    }

    const approachRange: [number, number] = stop.progressRatio <= 0.001
      ? [0, 1]
      : [
        Math.max(0, stop.progressRatio - 0.045),
        Math.min(1, stop.progressRatio + 0.03),
      ];
    const approachLinear = Math.min(
      1,
      Math.max(
        0,
        (travelProgress - approachRange[0]) /
          (approachRange[1] - approachRange[0] || 1),
      ),
    );
    const labelScale = stop.progressRatio <= 0.001
      ? 1.1
      : 0.84 + (1.1 - 0.84) * easeOutCubic(approachLinear);
    const fontSize = labelTheme.fontSize * scaleFactor * labelScale;
    const fontFamily = `${labelTheme.fontWeight} ${fontSize}px ${labelTheme.fontFamily}`;
    context.font = fontFamily;
    if ('letterSpacing' in context) {
      (context as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
        `${labelTheme.letterSpacing * fontSize}px`;
    }

    const textWidth = context.measureText(stop.place.name).width;
    const paddingX = labelTheme.plate.paddingX * scaleFactor;
    const paddingY = labelTheme.plate.paddingY * scaleFactor;
    const badgeSize = labelTheme.badge.enabled
      ? labelTheme.badge.size * scaleFactor
      : 0;
    const badgeGap = labelTheme.badge.enabled
      ? labelTheme.badge.gap * scaleFactor
      : 0;
    const labelWidth = textWidth + paddingX * 2 + badgeSize + badgeGap;
    const labelHeight = Math.max(
      fontSize * 1.28,
      labelTheme.plate.enabled
        ? fontSize + paddingY * 2
        : fontSize * 1.12,
    );
    const labelLeft = stop.placement === 'right'
      ? stop.screen.x + LABEL_GAP * scaleFactor
      : stop.placement === 'left'
        ? stop.screen.x - LABEL_GAP * scaleFactor - labelWidth
        : stop.screen.x - labelWidth / 2;
    const labelTop = stop.placement === 'bottom'
      ? stop.screen.y + LABEL_GAP * scaleFactor
      : stop.placement === 'top'
        ? stop.screen.y - LABEL_GAP * scaleFactor - labelHeight
        : stop.screen.y - labelHeight / 2;

    context.save();
    context.globalAlpha = labelOpacity;
    context.translate(labelLeft, labelTop);

    if (labelTheme.plate.enabled) {
      if (labelTheme.shadow.mode === 'drop') {
        context.shadowColor = withAlpha(
          labelTheme.shadow.color,
          labelTheme.shadow.opacity,
        );
        context.shadowBlur = labelTheme.shadow.blur * scaleFactor;
        context.shadowOffsetX = labelTheme.shadow.offsetX * scaleFactor;
        context.shadowOffsetY = labelTheme.shadow.offsetY * scaleFactor;
      }
      context.fillStyle = withAlpha(
        labelTheme.plate.fill,
        labelTheme.plate.opacity,
      );
      drawRoundRect(
        context,
        0,
        0,
        labelWidth,
        labelHeight,
        labelTheme.plate.radius * scaleFactor,
      );
      context.fill();
      if (labelTheme.plate.borderWidth > 0) {
        context.lineWidth = labelTheme.plate.borderWidth * scaleFactor;
        context.strokeStyle = labelTheme.plate.borderColor;
        context.stroke();
      }
      context.shadowColor = 'transparent';
      context.shadowBlur = 0;
    } else if (labelTheme.shadow.mode !== 'none') {
      context.shadowColor = withAlpha(
        labelTheme.shadow.color,
        labelTheme.shadow.opacity,
      );
      context.shadowBlur = labelTheme.shadow.blur * scaleFactor;
      context.shadowOffsetX = labelTheme.shadow.offsetX * scaleFactor;
      context.shadowOffsetY = labelTheme.shadow.offsetY * scaleFactor;
    }

    const textLeft = paddingX + badgeSize + badgeGap;
    const textCenterX = textLeft + textWidth / 2;
    const textCenterY = labelHeight / 2;

    if (labelTheme.badge.enabled) {
      context.fillStyle = labelTheme.badge.fill;
      drawRoundRect(
        context,
        paddingX,
        (labelHeight - badgeSize) / 2,
        badgeSize,
        badgeSize,
        labelTheme.badge.radius * scaleFactor,
      );
      context.fill();
      context.fillStyle = labelTheme.badge.text;
      context.font = `700 ${badgeSize * 0.52}px ${labelTheme.fontFamily}`;
      context.fillText(
        (index + 1).toString().padStart(2, '0'),
        paddingX + badgeSize / 2,
        labelHeight / 2,
      );
      context.font = fontFamily;
    }

    if (labelTheme.stroke.enabled && labelTheme.stroke.width > 0) {
      context.lineWidth = labelTheme.stroke.width * scaleFactor * 2;
      context.strokeStyle = withAlpha(
        labelTheme.stroke.color,
        labelTheme.stroke.opacity,
      );
      context.lineJoin = 'round';
      context.strokeText(stop.place.name, textCenterX, textCenterY);
    }

    context.fillStyle = withAlpha(labelTheme.fill, labelTheme.fillOpacity);
    context.fillText(stop.place.name, textCenterX, textCenterY);
    context.restore();
  });

  context.restore();
}
