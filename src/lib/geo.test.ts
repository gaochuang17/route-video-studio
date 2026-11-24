import { describe, expect, it } from 'vitest';
import * as turf from '@turf/turf';
import {
  createRouteSampler,
  distanceAlongRoute,
  partialRouteFromSampler,
  routeToPatternedDashedPath,
  sampleRoutePoint,
} from './geo';
import type { RouteLine } from '../types';

function createTestRoute(): RouteLine {
  return turf.lineString([
    [0, 0],
    [1, 0],
    [2, 0],
  ]) as RouteLine;
}

const project = (coordinates: [number, number]) => ({
  x: coordinates[0] * 100,
  y: coordinates[1] * -100,
});

describe('route sampler', () => {
  it('builds cumulative distances and samples exact route points', () => {
    const sampler = createRouteSampler(createTestRoute());

    expect(sampler.totalDistanceKm).toBeGreaterThan(200);
    expect(sampler.cumulativeDistances[0]).toBe(0);
    expect(sampler.cumulativeDistances[1]).toBeCloseTo(
      sampler.totalDistanceKm / 2,
      5,
    );

    const midpoint = sampleRoutePoint(sampler, sampler.totalDistanceKm / 2);
    const [lng, lat] = midpoint.geometry.coordinates;
    expect(lng).toBeCloseTo(1, 5);
    expect(lat).toBeCloseTo(0, 5);
  });

  it('builds a partial route and clamps distances to the route range', () => {
    const sampler = createRouteSampler(createTestRoute());
    const partial = partialRouteFromSampler(sampler, sampler.totalDistanceKm / 2);

    expect(partial).not.toBeNull();
    expect(partial?.geometry.coordinates).toHaveLength(3);
    expect(partial?.geometry.coordinates[1][0]).toBeCloseTo(1, 5);
    expect(partial?.geometry.coordinates[2][0]).toBeCloseTo(1, 5);
    expect(sampleRoutePoint(sampler, 9999).geometry.coordinates[0]).toBeCloseTo(2, 5);
  });

  it('locates a stop by its distance along the route', () => {
    const route = createTestRoute();

    expect(distanceAlongRoute(route, [0.5, 0])).toBeCloseTo(55.5, 0);
  });
});

describe('route SVG paths', () => {
  it('keeps dashed paths anchored to route distance', () => {
    const route = createTestRoute();
    const sampler = createRouteSampler(route);
    const path = routeToPatternedDashedPath(route, sampler, { project }, [10, 10]);

    expect(path.startsWith('M0.00 0.00')).toBe(true);
    expect(path).toContain('L');
  });

  it('returns an empty path when the pattern has no length', () => {
    const route = createTestRoute();
    const sampler = createRouteSampler(route);

    expect(routeToPatternedDashedPath(route, sampler, { project }, [0, 0])).toBe('');
  });
});
