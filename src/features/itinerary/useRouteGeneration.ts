import { useEffect, useMemo, useRef, useState } from 'react';
import * as turf from '@turf/turf';
import { createRouteLine } from '../../lib/geo';
import { fetchDrivingRoute } from './services/drivingRoute';
import { createStraightRoute } from './services/straightRoute';
import type { Place, RouteLine, RouteState } from '../../types';
import { createDisplayRouteLine } from '../../lib/routeShape';
import type {
  RouteShapeMode,
  RouteSimplificationStrength,
} from '../../lib/routeShape';

export function useRouteGeneration(
  places: Place[],
  routeShapeMode: RouteShapeMode = 'navigation',
  simplificationStrength: RouteSimplificationStrength = 'standard',
) {
  // 只用坐标顺序生成请求签名：顺序改变时重新请求，仅改名不会重复请求。
  const routeSignature = places
    .map((place) => place.lngLat.join(','))
    .join(';');

  const [route, setRoute] = useState<RouteState>({ status: 'idle' });
  // The signature is the real request dependency; reads below always use latest places.
  const placesRef = useRef(places);
  placesRef.current = places;

  useEffect(() => {
    if (places.length < 2) {
      setRoute({ status: 'idle' });
      return;
    }

    const controller = new AbortController();
    setRoute({ status: 'loading' });

    fetchDrivingRoute(placesRef.current, controller.signal)
      .then((generatedRoute) => {
        const routeLine = createRouteLine(generatedRoute.geometry);

        setRoute({
          ...generatedRoute,
          distanceKm: routeLine
            ? turf.length(routeLine, { units: 'kilometers' })
            : generatedRoute.distanceKm,
          status: 'ready',
        });
      })
      .catch((error) => {
        if (controller.signal.aborted) {
          return;
        }

        console.error(error);
        const fallbackRoute = createStraightRoute(placesRef.current);
        const fallbackLine = createRouteLine(fallbackRoute.geometry);

        setRoute({
          ...fallbackRoute,
          distanceKm: fallbackLine
            ? turf.length(fallbackLine, { units: 'kilometers' })
            : 0,
          status: 'ready',
        });
      });

    return () => controller.abort();
    // places is needed for the request body; the signature avoids renames triggering it.
  }, [routeSignature]);

  const exactRouteLine = useMemo(
    () => (route.geometry ? createRouteLine(route.geometry) : null),
    [route.geometry],
  );
  const routeLine = useMemo(
    () => exactRouteLine
      ? createDisplayRouteLine({
        routeLine: exactRouteLine,
        places,
        routeShapeMode,
        simplificationStrength,
      })
      : null,
    [
      exactRouteLine,
      places,
      routeShapeMode,
      simplificationStrength,
    ],
  );

  const routeDistanceKm = useMemo(() => {
    if (routeLine) {
      return turf.length(routeLine, { units: 'kilometers' });
    }

    return route.distanceKm ?? 0;
  }, [route.distanceKm, routeLine]);

  return {
    route,
    routeLine: routeLine as RouteLine | null,
    routeDistanceKm,
  };
}
