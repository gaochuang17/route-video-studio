import {
  DEFAULT_MANUAL_LEG_SECONDS,
  MIN_TIMELINE_DURATION_SECONDS,
  MAX_PLACE_PAUSE_SECONDS,
} from './constants';
import type {
  CreateTimelineOptions,
  ItineraryTimeline,
  TimelineSegment,
  TimelineStopInput,
} from './types';

const MIN_TRAVEL_SECONDS = 0.1;
const MANUAL_LEG_MAX_SECONDS = 30;

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

/**
 * 站点投影可能出现回退或重复；时间轴必须单调前进，
 * 因此这里把起点/终点吸附到路线端点，并限制中间站点不回退。
 */
function normalizeStops(
  stops: TimelineStopInput[],
  totalDistanceKm: number,
): Required<Pick<TimelineStopInput, 'placeId' | 'distanceKm' | 'pauseSeconds'>>[] {
  if (stops.length === 0) {
    return [];
  }

  const result = stops.map((stop) => ({
    placeId: stop.placeId,
    distanceKm: clamp(stop.distanceKm, 0, totalDistanceKm),
    pauseSeconds: clamp(stop.pauseSeconds ?? 0, 0, MAX_PLACE_PAUSE_SECONDS),
  }));

  result[0].distanceKm = 0;
  result[result.length - 1].distanceKm = totalDistanceKm;

  for (let index = 1; index < result.length; index += 1) {
    result[index].distanceKm = Math.max(
      result[index].distanceKm,
      result[index - 1].distanceKm,
    );
  }

  return result;
}

export function createItineraryTimeline({
  durationSeconds,
  totalDistanceKm,
  stops,
  timingMode = 'auto',
  legDurationOverrides = {},
}: CreateTimelineOptions): ItineraryTimeline {
  const safeDuration = clamp(durationSeconds, 0, Number.MAX_SAFE_INTEGER);
  const safeTotalDistance = Math.max(0, totalDistanceKm);
  const normalizedStops = normalizeStops(safeTotalDistance === 0 ? [] : stops, safeTotalDistance);

  const requestedDurations = normalizedStops.map((stop) => stop.pauseSeconds);
  const requestedDwellSeconds = requestedDurations.reduce(
    (total, duration) => total + duration,
    0,
  );
  const availableContentSeconds = Math.max(
    0,
    safeDuration,
  );
  const isManual = timingMode === 'manual';
  let effectiveDurations = requestedDurations;
  let dwellScale = 1;
  let dwellSeconds = 0;

  if (!isManual) {
    const maxDwellSeconds = Math.max(0, availableContentSeconds - MIN_TRAVEL_SECONDS);
    dwellScale = requestedDwellSeconds > maxDwellSeconds
      ? maxDwellSeconds / requestedDwellSeconds
      : 1;
    effectiveDurations = requestedDurations.map(
      (duration) => duration * dwellScale,
    );
  }
  dwellSeconds = effectiveDurations.reduce(
    (total, duration) => total + duration,
    0,
  );

  const travelLegs = normalizedStops.slice(0, -1).map((stop, index) => {
    const next = normalizedStops[index + 1];

    return {
      fromPlaceId: stop.placeId,
      toPlaceId: next.placeId,
      startDistanceKm: stop.distanceKm,
      endDistanceKm: next.distanceKm,
      distanceKm: Math.max(0, next.distanceKm - stop.distanceKm),
    };
  });
  const totalLegDistance = travelLegs.reduce(
    (total, leg) => total + leg.distanceKm,
    0,
  );
  let travelSeconds: number;
  const effectiveLegDurations = travelLegs.map((leg) => {
    const legId = `leg:${leg.fromPlaceId}:${leg.toPlaceId}`;
    const override = legDurationOverrides[legId];

    if (leg.distanceKm <= 0) {
      return 0;
    }

    return isManual
      ? clamp(
        Number.isFinite(override) && override > 0
          ? override
          : DEFAULT_MANUAL_LEG_SECONDS,
        MIN_TRAVEL_SECONDS,
        MANUAL_LEG_MAX_SECONDS,
      )
      : 0;
  });

  if (isManual) {
    const rawLegSeconds = effectiveLegDurations.reduce(
      (total, duration) => total + duration,
      0,
    );
    const rawTotalSeconds = dwellSeconds + rawLegSeconds;
    const scale = rawTotalSeconds > 0
      ? Math.max(
        1,
        MIN_TIMELINE_DURATION_SECONDS / rawTotalSeconds,
      )
      : 1;

    for (let index = 0; index < effectiveLegDurations.length; index += 1) {
      effectiveLegDurations[index] *= scale;
    }
    effectiveDurations = effectiveDurations.map(
      (duration) => duration * scale,
    );
    dwellSeconds = effectiveDurations.reduce(
      (total, duration) => total + duration,
      0,
    );
    travelSeconds = effectiveLegDurations.reduce(
      (total, duration) => total + duration,
      0,
    );
  } else {
    travelSeconds = Math.max(
      totalLegDistance > 0 ? MIN_TRAVEL_SECONDS : 0,
      availableContentSeconds - dwellSeconds,
    );
  }

  const segments: TimelineSegment[] = [];
  let cursor = 0;

  normalizedStops.forEach((stop, index) => {
    const requestedDuration = requestedDurations[index];
    const effectiveDuration = effectiveDurations[index];

    segments.push({
      id: `dwell:${stop.placeId}`,
      kind: 'dwell',
      startSeconds: cursor,
      endSeconds: cursor + effectiveDuration,
      durationSeconds: effectiveDuration,
      startDistanceKm: stop.distanceKm,
      endDistanceKm: stop.distanceKm,
      placeId: stop.placeId,
      requestedDurationSeconds: requestedDuration,
    });
    cursor += effectiveDuration;

    const leg = travelLegs[index];
    if (!leg) {
      return;
    }

    const legRatio = totalLegDistance > 0
      ? leg.distanceKm / totalLegDistance
      : 0;
    const legDuration = isManual
      ? effectiveLegDurations[index]
      : travelSeconds * legRatio;

    segments.push({
      id: `leg:${leg.fromPlaceId}:${leg.toPlaceId}`,
      kind: 'travel',
      startSeconds: cursor,
      endSeconds: cursor + legDuration,
      durationSeconds: legDuration,
      startDistanceKm: leg.startDistanceKm,
      endDistanceKm: leg.endDistanceKm,
      fromPlaceId: leg.fromPlaceId,
      toPlaceId: leg.toPlaceId,
    });
    cursor += legDuration;
  });

  const finalDuration = isManual ? cursor : safeDuration;

  // 修正浮点累计误差，保证相邻段首尾严格贴合。
  for (let index = 1; index < segments.length; index += 1) {
    segments[index].startSeconds = segments[index - 1].endSeconds;
  }

  const lastSegment = segments.at(-1);
  if (lastSegment && finalDuration > lastSegment.startSeconds) {
    lastSegment.endSeconds = finalDuration;
  }

  return {
    durationSeconds: finalDuration,
    totalDistanceKm: safeTotalDistance,
    requestedDwellSeconds,
    dwellSeconds,
    travelSeconds,
    timingMode,
    segments,
  };
}
