import type {
  ItineraryTimeline,
  TimelineSample,
  TimelineSegment,
} from './types';

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

function findSegment(
  segments: TimelineSegment[],
  elapsedSeconds: number,
): TimelineSegment | undefined {
  let low = 0;
  let high = segments.length - 1;

  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const segment = segments[middle];

    if (elapsedSeconds < segment.startSeconds) {
      high = middle - 1;
      continue;
    }

    if (elapsedSeconds > segment.endSeconds) {
      low = middle + 1;
      continue;
    }

    // 站点停留可以是 0s。 travels、dwell 共用边界时优先返回停留段，
    // 让时间轴终点和每个站点节点都能定位到对应的地点。
    let result = segment;
    let index = middle;

    while (
      index + 1 < segments.length &&
      segments[index + 1].startSeconds === elapsedSeconds
    ) {
      index += 1;

      if (segments[index].kind === 'dwell') {
        result = segments[index];
      } else if (result.kind !== 'dwell') {
        result = segments[index];
      }
    }

    return result;
  }

  return undefined;
}

export function sampleItineraryTimeline(
  timeline: ItineraryTimeline,
  elapsedSeconds: number,
): TimelineSample {
  const safeElapsed = clamp(elapsedSeconds, 0, timeline.durationSeconds);
  const segment = findSegment(timeline.segments, safeElapsed) ??
    timeline.segments.at(-1);

  if (!segment) {
    return {
      elapsedSeconds: safeElapsed,
      segmentId: 'empty',
      segmentKind: 'dwell',
      segmentProgress: 0,
      routeDistanceKm: 0,
      travelProgress: 0,
      isDwelling: false,
    };
  }

  const segmentProgress = segment.durationSeconds > 0
    ? clamp(
      (safeElapsed - segment.startSeconds) / segment.durationSeconds,
      0,
      1,
    )
    : 1;
  const routeDistanceKm = segment.startDistanceKm +
    (segment.endDistanceKm - segment.startDistanceKm) * segmentProgress;

  return {
    elapsedSeconds: safeElapsed,
    segmentId: segment.id,
    segmentKind: segment.kind,
    segmentProgress,
    routeDistanceKm,
    travelProgress: timeline.totalDistanceKm > 0
      ? clamp(routeDistanceKm / timeline.totalDistanceKm, 0, 1)
      : 0,
    isDwelling: segment.kind === 'dwell',
    activePlaceId: segment.kind === 'dwell' ? segment.placeId : undefined,
  };
}
