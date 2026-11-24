export type LocalKmPoint = { x: number; y: number };

export type CameraRailSample = {
  distanceKm: number;
  point: LocalKmPoint;
  vehicle: LocalKmPoint;
};

export type CameraRailNode = {
  distanceKm: number;
  point: LocalKmPoint;
};

export type CameraRailSegment = {
  startDistanceKm: number;
  endDistanceKm: number;
  startPoint: LocalKmPoint;
  endPoint: LocalKmPoint;
  leftRail: [LocalKmPoint, LocalKmPoint];
  rightRail: [LocalKmPoint, LocalKmPoint];
};

export type CameraRail = {
  nodes: CameraRailNode[];
  segments: CameraRailSegment[];
  cornerRadiusKm: number;
};

type BuildCameraRailOptions = {
  samples: CameraRailSample[];
  shortSideKm: number;
  stationSpacingKm: number;
  totalDistanceKm: number;
  /** 单条相机轨道允许偏离低频中心线的最大比例。 */
  railErrorRatio?: number;
  /** 左右范围线到相机轨道的距离；只做走廊边界，不直接驱动镜头。 */
  corridorWidthRatio?: number;
  /** 分段直线状态下允许的车身偏移比例。 */
  visibilityRatio?: number;
  /** 防止回头弯周围出现短碎轨道；超长路线会自动分成更多段。 */
  minimumSegmentRatio?: number;
};

type FittedRailSegment = {
  startIndex: number;
  endIndex: number;
  startPoint: LocalKmPoint;
  endPoint: LocalKmPoint;
  direction: LocalKmPoint;
  cost: number;
};

type FitCandidate = {
  valid: boolean;
  score: number;
  segment: Omit<FittedRailSegment, 'startIndex' | 'endIndex'>;
};

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

function subtract(a: LocalKmPoint, b: LocalKmPoint): LocalKmPoint {
  return { x: a.x - b.x, y: a.y - b.y };
}

function add(a: LocalKmPoint, b: LocalKmPoint): LocalKmPoint {
  return { x: a.x + b.x, y: a.y + b.y };
}

function multiply(a: LocalKmPoint, scale: number): LocalKmPoint {
  return { x: a.x * scale, y: a.y * scale };
}

function dot(a: LocalKmPoint, b: LocalKmPoint) {
  return a.x * b.x + a.y * b.y;
}

function cross(a: LocalKmPoint, b: LocalKmPoint) {
  return a.x * b.y - a.y * b.x;
}

function length(a: LocalKmPoint) {
  return Math.hypot(a.x, a.y);
}

function normalize(a: LocalKmPoint): LocalKmPoint {
  const size = length(a);
  return size > 0.000000001
    ? { x: a.x / size, y: a.y / size }
    : { x: 1, y: 0 };
}

function perpendicular(direction: LocalKmPoint): LocalKmPoint {
  return { x: -direction.y, y: direction.x };
}

function interpolate(
  start: LocalKmPoint,
  end: LocalKmPoint,
  ratio: number,
): LocalKmPoint {
  return add(start, multiply(subtract(end, start), ratio));
}

/**
 * 把一段低频中心线拟合成一条直线。
 * 拟合方向用 PCA，随后尝试一次沿法线的整体平移；
 * 平移只用于改善车辆可见性，不改变“该段是一条直线”的轨道性质。
 */
function fitRailSegment(
  samples: CameraRailSample[],
  startIndex: number,
  endIndex: number,
  railErrorKm: number,
  visibilityKm: number,
): FitCandidate {
  const count = endIndex - startIndex + 1;
  let centerX = 0;
  let centerY = 0;

  for (let index = startIndex; index <= endIndex; index += 1) {
    centerX += samples[index].point.x;
    centerY += samples[index].point.y;
  }
  centerX /= count;
  centerY /= count;

  let xx = 0;
  let xy = 0;
  let yy = 0;
  for (let index = startIndex; index <= endIndex; index += 1) {
    const dx = samples[index].point.x - centerX;
    const dy = samples[index].point.y - centerY;
    xx += dx * dx;
    xy += dx * dy;
    yy += dy * dy;
  }

  const trace = xx + yy;
  const halfTrace = trace / 2;
  const determinant = xx * yy - xy * xy;
  const discriminant = Math.sqrt(Math.max(0, halfTrace * halfTrace - determinant));
  const primary = halfTrace + discriminant;
  let direction = Math.abs(xy) > 0.000000001
    ? normalize({ x: primary - yy, y: xy })
    : xx >= yy
      ? { x: 1, y: 0 }
      : { x: 0, y: 1 };

  // PCA 方向有两个等价解；统一成“沿播放方向”，方便后续范围线命名和拐角处理。
  const endpointDirection = subtract(
    samples[endIndex].point,
    samples[startIndex].point,
  );
  if (dot(direction, endpointDirection) < 0) {
    direction = multiply(direction, -1);
  }

  const normal = perpendicular(direction);
  const projections = Array.from({ length: count }, (_, index) => {
    const relative = subtract(
      samples[startIndex + index].point,
      { x: centerX, y: centerY },
    );
    return dot(relative, direction);
  });
  const projectedStart = add(
    { x: centerX, y: centerY },
    multiply(direction, projections[0]),
  );
  const projectedEnd = add(
    { x: centerX, y: centerY },
    multiply(direction, projections[count - 1]),
  );

  // 整体平移可以补偿低频中心线相对车流的固定偏移；
  // 平移量本身也要接受轨道误差约束，避免为了贴车而破坏分段直线。
  let visibilityDeltaSum = 0;
  for (let index = 0; index < count; index += 1) {
    const railPoint = add(
      { x: centerX, y: centerY },
      multiply(direction, projections[index]),
    );
    visibilityDeltaSum += dot(
      subtract(samples[startIndex + index].vehicle, railPoint),
      normal,
    );
  }
  const preferredDelta = clamp(
    visibilityDeltaSum / count,
    -railErrorKm * 0.5,
    railErrorKm * 0.5,
  );

  let best: FitCandidate | null = null;
  for (const delta of [0, preferredDelta]) {
    let railErrorSquared = 0;
    let visibilityErrorSquared = 0;
    let maximumRailError = 0;
    let maximumVisibilityError = 0;

    for (let index = 0; index < count; index += 1) {
      const sample = samples[startIndex + index];
      const basePoint = add(
        { x: centerX, y: centerY },
        multiply(direction, projections[index]),
      );
      const railPoint = add(basePoint, multiply(normal, delta));
      const railError = Math.abs(
        dot(subtract(sample.point, railPoint), normal),
      );
      const visibilityError = length(subtract(railPoint, sample.vehicle));

      railErrorSquared += railError * railError;
      visibilityErrorSquared += visibilityError * visibilityError;
      maximumRailError = Math.max(maximumRailError, railError);
      maximumVisibilityError = Math.max(
        maximumVisibilityError,
        visibilityError,
      );
    }

    const score =
      railErrorSquared / (count * railErrorKm * railErrorKm) +
      visibilityErrorSquared / (count * visibilityKm * visibilityKm);
    const candidate: FitCandidate = {
      valid:
        maximumRailError <= railErrorKm &&
        maximumVisibilityError <= visibilityKm,
      score,
      segment: {
        startPoint: add(projectedStart, multiply(normal, delta)),
        endPoint: add(projectedEnd, multiply(normal, delta)),
        direction,
        cost: score,
      },
    };
    if (best === null || candidate.score < best.score) {
      best = candidate;
    }
  }

  return best ?? {
    valid: false,
    score: Number.POSITIVE_INFINITY,
    segment: {
      startPoint: projectedStart,
      endPoint: projectedEnd,
      direction,
      cost: Number.POSITIVE_INFINITY,
    },
  };
}

function joinAdjacentRails(
  previous: FittedRailSegment,
  current: FittedRailSegment,
  maximumJoinDistanceKm: number,
): LocalKmPoint {
  const startOffset = subtract(current.startPoint, previous.endPoint);
  const denominator = cross(previous.direction, current.direction);

  // 两条拟合直线的公共点优先用交点；近平行时用端点中点，避免长距离反向“缝合”。
  if (Math.abs(denominator) > 0.000000001) {
    const previousLength = dot(
      subtract(previous.endPoint, previous.startPoint),
      previous.direction,
    );
    const ratio = cross(startOffset, current.direction) / denominator;
    const projectedOffset = multiply(previous.direction, ratio);
    const intersection = add(previous.endPoint, projectedOffset);
    const staysNearPreviousEnd =
      Math.abs(ratio) <= Math.max(0.001, previousLength) + maximumJoinDistanceKm;
    const distanceToPrevious = length(
      subtract(intersection, previous.endPoint),
    );
    const distanceToCurrent = length(
      subtract(intersection, current.startPoint),
    );

    if (
      staysNearPreviousEnd &&
      distanceToPrevious <= maximumJoinDistanceKm &&
      distanceToCurrent <= maximumJoinDistanceKm
    ) {
      return intersection;
    }
  }

  return interpolate(previous.endPoint, current.startPoint, 0.5);
}

/**
 * 用动态规划做分段最小二乘。
 * 每个候选段的硬约束是：直线误差在走廊内、车辆偏移在可视窗口内；
 * 段 penalty 让算法倾向“少量长段”，而不是跟着每个小弯生成短段。
 */
export function buildCameraRail(
  options: BuildCameraRailOptions,
): CameraRail {
  const samples = options.samples;
  const sampleCount = samples.length;
  if (sampleCount < 2) {
    return createFallbackRail(options);
  }

  const railErrorRatio = options.railErrorRatio ?? 0.1;
  const corridorWidthRatio = options.corridorWidthRatio ?? 0.14;
  const visibilityRatio = options.visibilityRatio ?? 0.16;
  const minimumSegmentRatio = options.minimumSegmentRatio ?? 0.45;
  const railErrorKm = options.shortSideKm * railErrorRatio;
  const corridorWidthKm = options.shortSideKm * corridorWidthRatio;
  const visibilityKm = options.shortSideKm * visibilityRatio;
  const cornerRadiusKm = options.shortSideKm * 0.04;
  const minimumSegmentKm = clamp(
    options.shortSideKm * minimumSegmentRatio,
    options.stationSpacingKm * 2,
    Math.max(options.stationSpacingKm * 2, options.totalDistanceKm),
  );
  const minimumSpan = clamp(
    Math.ceil(minimumSegmentKm / options.stationSpacingKm),
    1,
    sampleCount - 1,
  );
  const segmentPenalty = 2.5;

  const bestCost = Array.from({ length: sampleCount }, () => Number.POSITIVE_INFINITY);
  const previousStart = Array.from({ length: sampleCount }, () => -1);
  bestCost[0] = 0;

  for (let startIndex = 0; startIndex < sampleCount - 1; startIndex += 1) {
    const baseCost = startIndex === 0 ? 0 : bestCost[startIndex - 1];
    const hasCompletePrefix = startIndex === 0 ||
      (Number.isFinite(baseCost) && previousStart[startIndex - 1] >= 0);
    if (!hasCompletePrefix || !Number.isFinite(baseCost)) {
      continue;
    }

    for (
      let endIndex = startIndex + minimumSpan;
      endIndex < sampleCount;
      endIndex += 1
    ) {
      const fit = fitRailSegment(
        samples,
        startIndex,
        endIndex,
        railErrorKm,
        visibilityKm,
      );
      if (!fit.valid || !Number.isFinite(fit.score)) {
        continue;
      }

      const totalCost = baseCost + fit.score + segmentPenalty;
      if (totalCost < bestCost[endIndex]) {
        bestCost[endIndex] = totalCost;
        previousStart[endIndex] = startIndex;
      }
    }
  }

  const fittedSegments: FittedRailSegment[] = [];
  if (Number.isFinite(bestCost[sampleCount - 1])) {
    let endIndex = sampleCount - 1;
    while (endIndex >= 0) {
      const startIndex = previousStart[endIndex];
      if (startIndex < 0) {
        break;
      }

      const fit = fitRailSegment(
        samples,
        startIndex,
        endIndex,
        railErrorKm,
        visibilityKm,
      );
      fittedSegments.unshift({
        startIndex,
        endIndex,
        ...fit.segment,
      });
      endIndex = startIndex - 1;
    }
  }

  if (fittedSegments.length === 0) {
    return createFallbackRail(options);
  }

  const nodes: CameraRailNode[] = [{
    distanceKm: samples[0].distanceKm,
    point: fittedSegments[0].startPoint,
  }];
  const maximumJoinDistanceKm = railErrorKm * 2;

  for (let index = 1; index < fittedSegments.length; index += 1) {
    const previous = fittedSegments[index - 1];
    const current = fittedSegments[index];
    const boundaryDistanceKm =
      (samples[previous.endIndex].distanceKm +
        samples[current.startIndex].distanceKm) / 2;

    nodes.push({
      distanceKm: boundaryDistanceKm,
      point: joinAdjacentRails(previous, current, maximumJoinDistanceKm),
    });
  }
  nodes.push({
    distanceKm: samples[sampleCount - 1].distanceKm,
    point: fittedSegments[fittedSegments.length - 1].endPoint,
  });

  const segments: CameraRailSegment[] = fittedSegments.map((_, index) => {
    const startPoint = nodes[index].point;
    const endPoint = nodes[index + 1].point;
    const direction = normalize(subtract(endPoint, startPoint));
    const offset = multiply(perpendicular(direction), corridorWidthKm);

    return {
      startDistanceKm: nodes[index].distanceKm,
      endDistanceKm: nodes[index + 1].distanceKm,
      startPoint,
      endPoint,
      leftRail: [
        add(startPoint, offset),
        add(endPoint, offset),
      ],
      rightRail: [
        subtract(startPoint, offset),
        subtract(endPoint, offset),
      ],
    };
  });

  return { nodes, segments, cornerRadiusKm };
}

function createFallbackRail(options: BuildCameraRailOptions): CameraRail {
  const first = options.samples[0];
  const last = options.samples[options.samples.length - 1];
  const start = first?.point ?? { x: 0, y: 0 };
  const end = last?.point ?? { x: 1, y: 0 };
  const direction = normalize(subtract(end, start));
  const offset = multiply(
    perpendicular(direction),
    options.shortSideKm * (options.corridorWidthRatio ?? 0.14),
  );
  const nodeDistance = last?.distanceKm ?? options.totalDistanceKm;

  return {
    nodes: [
      { distanceKm: first?.distanceKm ?? 0, point: start },
      { distanceKm: nodeDistance, point: end },
    ],
    segments: [{
      startDistanceKm: first?.distanceKm ?? 0,
      endDistanceKm: nodeDistance,
      startPoint: start,
      endPoint: end,
      leftRail: [add(start, offset), add(end, offset)],
      rightRail: [subtract(start, offset), subtract(end, offset)],
    }],
    cornerRadiusKm: options.shortSideKm * 0.04,
  };
}

function findSegmentIndex(rail: CameraRail, distanceKm: number) {
  let low = 0;
  let high = rail.nodes.length - 2;

  while (low < high) {
    const middle = Math.floor((low + high + 1) / 2);
    if (rail.nodes[middle].distanceKm <= distanceKm) {
      low = middle;
    } else {
      high = middle - 1;
    }
  }

  return Math.min(Math.max(0, low), rail.nodes.length - 2);
}

function sampleQuadraticCorner(
  start: LocalKmPoint,
  corner: LocalKmPoint,
  end: LocalKmPoint,
  ratio: number,
): LocalKmPoint {
  const inverse = 1 - ratio;

  return {
    x: inverse * inverse * start.x +
      2 * inverse * ratio * corner.x +
      ratio * ratio * end.x,
    y: inverse * inverse * start.y +
      2 * inverse * ratio * corner.y +
      ratio * ratio * end.y,
  };
}

/**
 * 按真实车辆里程采样轨道。
 * 轨道本身是少量长直线；只在相邻轨道交界附近用二次 Bezier 做有限圆角。
 */
export function sampleCameraRail(
  rail: CameraRail,
  distanceKm: number,
): LocalKmPoint {
  if (rail.nodes.length === 1) {
    return rail.nodes[0].point;
  }

  const segmentIndex = findSegmentIndex(rail, distanceKm);
  const segment = rail.segments[segmentIndex];
  const ratio = clamp(
    (distanceKm - segment.startDistanceKm) /
      (segment.endDistanceKm - segment.startDistanceKm),
    0,
    1,
  );
  const cornerIndex = segmentIndex + 1;
  const corner = rail.nodes[cornerIndex];
  const nextNode = rail.nodes[cornerIndex + 1];
  const previousSpanKm =
    corner.distanceKm - rail.nodes[segmentIndex].distanceKm;
  const nextSpanKm = nextNode
    ? nextNode.distanceKm - corner.distanceKm
    : Number.POSITIVE_INFINITY;
  const radius = Math.min(
    rail.cornerRadiusKm,
    Math.max(0, previousSpanKm * 0.45),
    Math.max(0, (nextSpanKm ?? Number.POSITIVE_INFINITY) * 0.45),
  );
  const distanceToCorner = Math.abs(distanceKm - corner.distanceKm);

  if (cornerIndex > 0 && radius > 0 && distanceToCorner <= radius) {
    const previousDirection = normalize(subtract(
      corner.point,
      rail.nodes[segmentIndex].point,
    ));
    const next = rail.nodes[cornerIndex + 1];
    const nextDirection = next
      ? normalize(subtract(next.point, corner.point))
      : normalize(subtract(segment.endPoint, segment.startPoint));
    const cornerStart = subtract(corner.point, multiply(previousDirection, radius));
    const cornerEnd = add(corner.point, multiply(nextDirection, radius));
    const cornerRatio =
      (distanceKm - corner.distanceKm + radius) / (radius * 2);

    return sampleQuadraticCorner(cornerStart, corner.point, cornerEnd, cornerRatio);
  }

  return interpolate(segment.startPoint, segment.endPoint, ratio);
}
