import type { LabelPlacement } from '../../types';
import type { ScreenPoint } from './types';

export function withAlpha(color: string, opacity: number) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) {
    return color;
  }

  const value = Number.parseInt(color.slice(1), 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${opacity})`;
}

export function drawRoundRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  const safeRadius = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + safeRadius, y);
  context.arcTo(x + width, y, x + width, y + height, safeRadius);
  context.arcTo(x + width, y + height, x, y + height, safeRadius);
  context.arcTo(x, y + height, x, y, safeRadius);
  context.arcTo(x, y, x + width, y, safeRadius);
  context.closePath();
}

function distancePointToSegment(
  point: ScreenPoint,
  start: ScreenPoint,
  end: ScreenPoint,
) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const ratio = lengthSquared > 0
    ? Math.min(
      1,
      Math.max(
        0,
        ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared,
      ),
    )
    : 0;

  return Math.hypot(
    point.x - (start.x + dx * ratio),
    point.y - (start.y + dy * ratio),
  );
}

function routeDistanceAtPoint(routePoints: ScreenPoint[], point: ScreenPoint) {
  let nearest = Number.POSITIVE_INFINITY;
  for (let index = 1; index < routePoints.length; index += 1) {
    nearest = Math.min(
      nearest,
      distancePointToSegment(point, routePoints[index - 1], routePoints[index]),
    );
  }
  return nearest;
}

export function chooseLabelPlacement(
  point: ScreenPoint,
  routePoints: ScreenPoint[],
  width: number,
  height: number,
  labelWidth: number,
  labelHeight: number,
  gap: number,
): LabelPlacement {
  const candidates: LabelPlacement[] = ['right', 'left', 'top', 'bottom'];
  const boxes = candidates.map((placement) => {
    if (placement === 'left') {
      return {
        placement,
        box: {
          minX: point.x - gap - labelWidth,
          maxX: point.x - gap,
          minY: point.y - labelHeight / 2,
          maxY: point.y + labelHeight / 2,
        },
      };
    }
    if (placement === 'right') {
      return {
        placement,
        box: {
          minX: point.x + gap,
          maxX: point.x + gap + labelWidth,
          minY: point.y - labelHeight / 2,
          maxY: point.y + labelHeight / 2,
        },
      };
    }
    if (placement === 'top') {
      return {
        placement,
        box: {
          minX: point.x - labelWidth / 2,
          maxX: point.x + labelWidth / 2,
          minY: point.y - gap - labelHeight,
          maxY: point.y - gap,
        },
      };
    }
    return {
      placement,
      box: {
        minX: point.x - labelWidth / 2,
        maxX: point.x + labelWidth / 2,
        minY: point.y + gap,
        maxY: point.y + gap + labelHeight,
      },
    };
  });

  return boxes
    .map(({ placement, box }) => {
      const routeDistance = routeDistanceAtPoint(routePoints, {
        x: box.minX,
        y: box.minY,
      }) + routeDistanceAtPoint(routePoints, { x: box.maxX, y: box.maxY });
      const overflow = Math.max(0, -box.minX) +
        Math.max(0, box.maxX - width) +
        Math.max(0, -box.minY) +
        Math.max(0, box.maxY - height);
      return {
        placement,
        score: routeDistance +
          (placement === 'right' ? 20 : placement === 'left' ? 12 : 0) -
          overflow * 6,
      };
    })
    .sort((left, right) => right.score - left.score)[0]?.placement ?? 'right';
}
