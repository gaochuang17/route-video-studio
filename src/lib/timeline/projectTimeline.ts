import type { Place, RouteLine } from '../../types';
import { createItineraryTimeline } from './createTimeline';
import { createTimelineStops } from './routeStops';
import type { TimelineTimingMode } from './types';

export type ProjectTimelineTiming = {
  timingMode: TimelineTimingMode;
  legDurationOverrides: Record<string, number>;
};

export function createProjectTimeline({
  routeLine,
  routeDistanceKm,
  places,
  targetDurationSeconds,
  timingMode,
  legDurationOverrides,
}: {
  routeLine: RouteLine | null;
  routeDistanceKm: number;
  places: Place[];
  targetDurationSeconds: number;
  timingMode: TimelineTimingMode;
  legDurationOverrides: Record<string, number>;
}) {
  if (!routeLine || routeDistanceKm <= 0) {
    return null;
  }

  return createItineraryTimeline({
    durationSeconds: targetDurationSeconds,
    totalDistanceKm: routeDistanceKm,
    stops: createTimelineStops(routeLine, places),
    timingMode,
    legDurationOverrides,
  });
}
