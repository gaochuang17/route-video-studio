import { useMemo } from 'react';
import type { RefObject } from 'react';
import type maplibregl from 'maplibre-gl';
import {
  createRoutePatternLengths,
  createRouteSampler,
  distanceAlongRoute,
  partialRouteFromSampler,
  routeBearingAt,
  routeToPath,
  routeToPatternedDashedPath,
  routeToSegmentedPaths,
  sampleRoutePoint,
} from '../../../lib/geo';
import { getRouteDashPattern } from '../../../lib/routeAppearance';
import type { Place, ResolvedRouteAppearance, RouteLine } from '../../../types';

type UseRoutePathsOptions = {
  mapRef: RefObject<maplibregl.Map | null>;
  mapReady: boolean;
  mapVersion: number;
  routeLine: RouteLine | null;
  places: Place[];
  routeTheme: ResolvedRouteAppearance;
  routeScaleFactor: number;
  previewWidth: number;
  previewHeight: number;
  travelProgress: number;
  traveledDistanceKm: number;
};

export function useRoutePaths({
  mapRef,
  mapReady,
  mapVersion,
  routeLine,
  places,
  routeTheme,
  routeScaleFactor,
  previewWidth,
  previewHeight,
  travelProgress,
  traveledDistanceKm,
}: UseRoutePathsOptions) {
  // 缓存路线分段里程；这是动画、相机和标记定位的统一采样来源。
  const routeSampler = useMemo(
    () => (routeLine ? createRouteSampler(routeLine) : null),
    [routeLine],
  );

  const plannedPattern = useMemo(
    () =>
      getRouteDashPattern(routeTheme.planned).map(
        (length) => length * routeScaleFactor,
      ),
    [routeScaleFactor, routeTheme],
  );

  const plannedPath = useMemo(() => {
    const map = mapRef.current;

    if (!routeLine || !mapReady || !map) {
      return '';
    }

    return plannedPattern.length === 0 ? routeToPath(routeLine, map) : '';
  }, [mapReady, mapVersion, plannedPattern.length, routeLine]);

  // 周期只随路线、样式和画幅变化；地图 move 时复用同一组里程锚点。
  const routeDashPattern = useMemo(() => {
    const map = mapRef.current;

    if (
      !routeLine ||
      !routeSampler ||
      !mapReady ||
      !map ||
      plannedPattern.length === 0
    ) {
      return null;
    }

    return createRoutePatternLengths(
      routeLine,
      routeSampler,
      map,
      plannedPattern,
      previewWidth,
      previewHeight,
    );
  }, [
    createRoutePatternLengths,
    mapReady,
    routeLine,
    routeSampler,
    plannedPattern,
    previewHeight,
    previewWidth,
  ]);

  const plannedDashedPath = useMemo(() => {
    const map = mapRef.current;

    if (
      !routeLine ||
      !routeSampler ||
      !mapReady ||
      !map ||
      !routeDashPattern
    ) {
      return '';
    }

    return routeToPatternedDashedPath(
      routeLine,
      routeSampler,
      map,
      routeDashPattern,
    );
  }, [
    mapReady,
    mapVersion,
    routeLine,
    routeSampler,
    routeDashPattern,
  ]);

  const stopRoutePositions = useMemo(() => {
    if (!routeLine || !routeSampler) {
      return [];
    }

    return places.map((place) => {
      const alongKm = distanceAlongRoute(routeLine, place.lngLat);

      return {
        place,
        alongKm,
        routePoint: sampleRoutePoint(routeSampler, alongKm),
      };
    });
  }, [places, routeLine, routeSampler]);

  const traveledLine = useMemo(
    () =>
      routeSampler && travelProgress > 0.002
        ? partialRouteFromSampler(routeSampler, traveledDistanceKm)
        : null,
    [routeSampler, travelProgress, traveledDistanceKm],
  );

  const traveledPath = useMemo(() => {
    const map = mapRef.current;

    if (!traveledLine || !mapReady || !map) {
      return '';
    }

    return routeToPath(traveledLine, map);
  }, [mapReady, mapVersion, traveledLine]);

  const traveledDashedPath = useMemo(() => {
    const map = mapRef.current;
    const patternPx = getRouteDashPattern(routeTheme.traveled).map(
      (length) => length * routeScaleFactor,
    );

    if (
      !routeLine ||
      !routeSampler ||
      !traveledLine ||
      !mapReady ||
      !map ||
      patternPx.length === 0
    ) {
      return '';
    }

    const patternKm = createRoutePatternLengths(
      routeLine,
      routeSampler,
      map,
      patternPx,
      previewWidth,
      previewHeight,
    );

    if (!patternKm) {
      return '';
    }

    return routeToPatternedDashedPath(
      traveledLine,
      routeSampler,
      map,
      patternKm,
      traveledDistanceKm,
    );
  }, [
    mapReady,
    mapVersion,
    previewHeight,
    previewWidth,
    routeLine,
    routeSampler,
    routeScaleFactor,
    routeTheme,
    traveledDistanceKm,
    traveledLine,
  ]);

  const traveledSegmentPaths = useMemo(() => {
    const map = mapRef.current;

    if (!traveledLine || !mapReady || !map) {
      return [] as string[];
    }

    return routeToSegmentedPaths(traveledLine, map, 18);
  }, [mapReady, mapVersion, traveledLine]);

  const currentPoint = useMemo(
    () =>
      routeSampler
        ? sampleRoutePoint(routeSampler, traveledDistanceKm)
        : null,
    [routeSampler, traveledDistanceKm],
  );

  const vehicleBearing = useMemo(
    () =>
      routeSampler
        ? routeBearingAt(routeSampler, traveledDistanceKm)
        : 0,
    [routeSampler, traveledDistanceKm],
  );

  return {
    currentPoint,
    plannedDashedPath,
    plannedPath,
    routeSampler,
    stopRoutePositions,
    traveledDashedPath,
    traveledPath,
    traveledSegmentPaths,
    vehicleBearing,
  };
}
