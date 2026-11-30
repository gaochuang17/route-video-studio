import * as turf from '@turf/turf';
import { describe, expect, it } from 'vitest';
import type { Place, RouteLine } from '../types';
import { createDisplayRouteLine } from './routeShape';

const exactRoute = turf.lineString([
  [100.229, 26.863],
  [100.238, 26.884],
  [100.231, 26.898],
  [100.249, 26.919],
  [100.242, 26.943],
  [100.262, 26.966],
  [100.254, 26.987],
  [100.256, 26.991],
  [100.255, 26.995],
  [100.257, 26.999],
  [100.256, 27.003],
  [100.258, 27.007],
  [100.257, 27.011],
  [100.259, 27.015],
  [100.258, 27.019],
  [100.260, 27.023],
  [100.259, 27.027],
  [100.273, 27.008],
  [100.265, 27.032],
  [100.28, 27.048],
  [100.271, 27.062],
  [100.284, 27.077],
  [100.274, 27.091],
  [100.288, 27.106],
  [100.278, 27.121],
  [100.291, 27.136],
  [100.281, 27.151],
  [100.294, 27.166],
  [100.284, 27.181],
  [99.706, 27.829],
]) as RouteLine;

const places: Place[] = [
  { id: 'a', name: '丽江', lngLat: [100.229, 26.863] },
  { id: 'b', name: '香格里拉', lngLat: [100.254, 26.987] },
  { id: 'c', name: '雨崩', lngLat: [99.706, 27.829] },
];

function simplify(strength: 'light' | 'standard' | 'high') {
  return createDisplayRouteLine({
    routeLine: exactRoute,
    places,
    routeShapeMode: 'simplified',
    simplificationStrength: strength,
  });
}

describe('display route shape', () => {
  it('keeps navigation geometry unchanged', () => {
    const routeLine = createDisplayRouteLine({
      routeLine: exactRoute,
      places,
      routeShapeMode: 'navigation',
      simplificationStrength: 'standard',
    });

    expect(routeLine).toBe(exactRoute);
  });

  it('reduces coordinate count while preserving the route endpoints', () => {
    const routeLine = simplify('standard');

    expect(routeLine.geometry.coordinates.length).toBeLessThan(
      exactRoute.geometry.coordinates.length,
    );
    expect(routeLine.geometry.coordinates[0]).toEqual(
      exactRoute.geometry.coordinates[0],
    );
    expect(routeLine.geometry.coordinates.at(-1)).toEqual(
      exactRoute.geometry.coordinates.at(-1),
    );
  });

  it('produces fewer or equal coordinates as simplification increases', () => {
    const light = simplify('light').geometry.coordinates.length;
    const standard = simplify('standard').geometry.coordinates.length;
    const high = simplify('high').geometry.coordinates.length;

    expect(high).toBeLessThanOrEqual(standard);
    expect(standard).toBeLessThanOrEqual(light);
  });

  it('keeps every configured place close to the simplified route', () => {
    const routeLine = simplify('standard');

    places.forEach((place) => {
      const nearest = turf.nearestPointOnLine(routeLine, turf.point(place.lngLat));
      const distanceKm = turf.distance(
        turf.point(nearest.geometry.coordinates as [number, number]),
        turf.point(place.lngLat),
        { units: 'kilometers' },
      );

      expect(distanceKm).toBeLessThan(8);
    });
  });
});
