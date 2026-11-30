import { useMemo } from 'react';
import type { RefObject } from 'react';
import type maplibregl from 'maplibre-gl';
import type { Feature, Point } from 'geojson';
import type { LabelPlacement, Place, RouteLine } from '../../../types';
import type { NearbyCity } from '../../../lib/nearbyCities';
import { projectToScreen } from '../../../lib/geo/screenProjection';
import { chooseViewportLabelPlacement } from '../lib/labelLayout';

export type StopRoutePosition = {
  place: Place;
  alongKm: number;
  routePoint: Feature<Point>;
};

export type ProjectedStopMarker = Place & {
  x: number;
  y: number;
  labelPlacement: LabelPlacement;
  reached: boolean;
  progressRatio: number;
};

export type ProjectedCityMarker = NearbyCity & {
  x: number;
  y: number;
};

export type ProjectedVehicle = {
  x: number;
  y: number;
  bearing: number;
} | null;

type UsePreviewProjectionOptions = {
  mapRef: RefObject<maplibregl.Map | null>;
  mapReady: boolean;
  mapVersion: number;
  routeLine: RouteLine | null;
  stopRoutePositions: StopRoutePosition[];
  autoLabelPlacements: Record<string, LabelPlacement>;
  previewWidth: number;
  previewHeight: number;
  routeDistanceKm: number;
  traveledDistanceKm: number;
  nearbyCities: NearbyCity[];
  currentPoint: Feature<Point> | null;
  vehicleBearing: number;
};

function isFiniteScreenPoint(point: { x: number; y: number }) {
  return Number.isFinite(point.x) && Number.isFinite(point.y);
}

export function usePreviewProjection({
  mapRef,
  mapReady,
  mapVersion,
  routeLine,
  stopRoutePositions,
  autoLabelPlacements,
  previewWidth,
  previewHeight,
  routeDistanceKm,
  traveledDistanceKm,
  nearbyCities,
  currentPoint,
  vehicleBearing,
}: UsePreviewProjectionOptions) {
  const stopMarkers = useMemo(() => {
    const map = mapRef.current;

    if (!routeLine || !mapReady || !map) {
      return [] as ProjectedStopMarker[];
    }

    return stopRoutePositions.map(({ place, alongKm, routePoint }) => {
      const screen = projectToScreen(
        map,
        routePoint.geometry.coordinates as [number, number],
      );

      if (!screen.inFront || !isFiniteScreenPoint(screen)) {
        return null;
      }

      return {
        ...place,
        x: screen.x,
        y: screen.y,
        labelPlacement:
          place.labelPlacement ??
          autoLabelPlacements[place.id] ??
          chooseViewportLabelPlacement(
            screen,
            previewWidth,
            previewHeight,
          ),
        reached: traveledDistanceKm + 0.01 >= alongKm,
        progressRatio:
          routeDistanceKm > 0 ? alongKm / routeDistanceKm : 0,
      };
    }).filter((marker): marker is ProjectedStopMarker => marker !== null);
  }, [
    autoLabelPlacements,
    mapReady,
    mapVersion,
    previewHeight,
    previewWidth,
    routeDistanceKm,
    routeLine,
    stopRoutePositions,
    traveledDistanceKm,
  ]);

  const cityMarkers = useMemo(() => {
    const map = mapRef.current;

    if (!mapReady || !map) {
      return [] as ProjectedCityMarker[];
    }

    return nearbyCities
      .map((city) => {
        const screen = projectToScreen(map, city.lngLat);

        return {
          ...city,
          x: screen.x,
          y: screen.y,
        inFront: screen.inFront,
        };
      })
      .filter(
        (city) =>
          isFiniteScreenPoint(city) &&
          city.inFront &&
          city.x >= -24 &&
          city.x <= previewWidth + 24 &&
          city.y >= -24 &&
          city.y <= previewHeight + 24,
      );
  }, [
    mapReady,
    mapVersion,
    nearbyCities,
    previewHeight,
    previewWidth,
  ]);

  const vehicle = useMemo(() => {
    const map = mapRef.current;

    if (!currentPoint || !mapReady || !map) {
      return null;
    }

    const screen = projectToScreen(
      map,
      currentPoint.geometry.coordinates as [number, number],
    );

    if (!screen.inFront || !isFiniteScreenPoint(screen)) {
      return null;
    }

    return {
      x: screen.x,
      y: screen.y,
      bearing: vehicleBearing - map.getBearing(),
    };
  }, [
    currentPoint,
    mapReady,
    mapVersion,
    traveledDistanceKm,
    vehicleBearing,
  ]);

  return {
    cityMarkers,
    stopMarkers,
    vehicle,
  };
}
