import type { LabelPlacement } from '../../../types';

export type ScreenPoint = { x: number; y: number };

export type ScreenBox = {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
};

export const LABEL_ANCHOR_GAP = 20;

export const LABEL_TAIL_LENGTH = 14;

export const LABEL_APPROACH_PROGRESS = 0.045;

export const LABEL_SETTLE_PROGRESS = 0.03;

export function createScreenBox(
  point: ScreenPoint,
  placement: LabelPlacement,
  labelWidth: number,
  labelHeight: number,
  gap: number,
  tailLength: number,
): ScreenBox {
  if (placement === 'right') {
    const minX = point.x + gap;
    return {
      minX,
      maxX: minX + tailLength + labelWidth,
      minY: point.y - labelHeight / 2,
      maxY: point.y + labelHeight / 2,
    };
  }

  if (placement === 'left') {
    const maxX = point.x - gap;
    return {
      minX: maxX - tailLength - labelWidth,
      maxX,
      minY: point.y - labelHeight / 2,
      maxY: point.y + labelHeight / 2,
    };
  }

  if (placement === 'top') {
    const maxY = point.y - gap;
    return {
      minX: point.x - labelWidth / 2,
      maxX: point.x + labelWidth / 2,
      minY: maxY - tailLength - labelHeight,
      maxY,
    };
  }

  const minY = point.y + gap;
  return {
    minX: point.x - labelWidth / 2,
    maxX: point.x + labelWidth / 2,
    minY,
    maxY: minY + tailLength + labelHeight,
  };
}

function getBoxDistance(left: ScreenBox, right: ScreenBox): number {
  const gapX = Math.max(
    0,
    Math.max(left.minX - right.maxX, right.minX - left.maxX),
  );
  const gapY = Math.max(
    0,
    Math.max(left.minY - right.maxY, right.minY - left.maxY),
  );
  return Math.hypot(gapX, gapY);
}

function boxesOverlap(left: ScreenBox, right: ScreenBox): boolean {
  return (
    left.minX < right.maxX &&
    right.minX < left.maxX &&
    left.minY < right.maxY &&
    right.minY < left.maxY
  );
}

function getRouteBoxDistance(
  routePoints: ScreenPoint[],
  box: ScreenBox,
): number {
  let nearest = Number.POSITIVE_INFINITY;

  for (let index = 0; index < routePoints.length - 1; index += 1) {
    const start = routePoints[index];
    const end = routePoints[index + 1];
    const distance = getBoxDistance(box, {
      minX: Math.min(start.x, end.x),
      maxX: Math.max(start.x, end.x),
      minY: Math.min(start.y, end.y),
      maxY: Math.max(start.y, end.y),
    });
    nearest = Math.min(nearest, distance);
  }

  return nearest;
}

function getViewportOverflow(
  box: ScreenBox,
  width: number,
  height: number,
): number {
  return (
    Math.max(0, -box.minX) +
    Math.max(0, box.maxX - width) +
    Math.max(0, -box.minY) +
    Math.max(0, box.maxY - height)
  );
}

/**
 * 自动方向先检查标签占位框与路线的距离，再兼顾画面边界和其他标签。
 * 碰撞惩罚远大于路线加分，保证优先避开路线和已排好的标签。
 */
export function chooseRouteAwareLabelPlacement(input: {
  point: ScreenPoint;
  routePoints: ScreenPoint[];
  width: number;
  height: number;
  labelWidth: number;
  labelHeight: number;
  gap: number;
  tailLength: number;
  clearanceTarget: number;
  occupiedLabels?: ScreenBox[];
  stopBoxes?: Array<{ box: ScreenBox; index: number }>;
  stopIndex: number;
}): LabelPlacement {
  const candidates: LabelPlacement[] = ['right', 'left', 'top', 'bottom'];
  let bestPlacement: LabelPlacement = 'right';
  let bestScore = Number.NEGATIVE_INFINITY;

  for (const placement of candidates) {
    const box = createScreenBox(
      input.point,
      placement,
      input.labelWidth,
      input.labelHeight,
      input.gap,
      input.tailLength,
    );
    const routeDistance = getRouteBoxDistance(input.routePoints, box);
    const routeScore = Math.min(routeDistance, input.clearanceTarget);
    const overflow = getViewportOverflow(box, input.width, input.height);
    const collidesLabel = input.occupiedLabels?.some((item) =>
      boxesOverlap(box, item),
    );
    const collidesStop = input.stopBoxes?.some(
      (item) => item.index !== input.stopIndex && boxesOverlap(box, item.box),
    );
    const preference = placement === 'right' ? 3 : placement === 'left' ? 2 : 0;
    const score =
      routeScore -
      overflow * 4 -
      (collidesLabel ? input.clearanceTarget * 3 : 0) -
      (collidesStop ? input.clearanceTarget * 2 : 0) +
      preference;

    if (score > bestScore) {
      bestScore = score;
      bestPlacement = placement;
    }
  }

  return bestPlacement;
}

/** 路线数据尚未投影时只做一帧兜底；正式布局会由路线感知算法缓存。 */
export const chooseViewportLabelPlacement = (
  screen: ScreenPoint,
  width: number,
  height: number,
): LabelPlacement => {
  const left = screen.x;
  const right = width - screen.x;
  const top = screen.y;
  const bottom = height - screen.y;
  const horizontalCenterSpace = Math.min(left, right);
  const scores: Record<LabelPlacement, number> = {
    left,
    right,
    top: top + horizontalCenterSpace * 0.25,
    bottom: bottom + horizontalCenterSpace * 0.25,
  };

  return (Object.keys(scores) as LabelPlacement[]).reduce(
    (best, placement) =>
      scores[placement] > scores[best] ? placement : best,
    'right',
  );
};
