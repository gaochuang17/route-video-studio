import { describe, expect, it } from 'vitest';
import * as turf from '@turf/turf';
import {
  createRouteSampler,
  distanceAlongRoute,
  partialRouteFromSampler,
  routeToPath,
  routeToPatternedDashedPath,
  sampleRoutePoint,
} from './geo';
import { filterProjectionJumps } from './geo/screenProjection';
import { projectToScreen } from './geo/screenProjection';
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
  it('splits routes when a point crosses behind the camera', () => {
    const map = {
      project: () => ({ x: 0, y: 0 }),
      transform: {
        tileZoom: 10,
        worldSize: 1,
        locationCoordinate: (lngLat: { lng: number }) => ({
          x: lngLat.lng,
          y: 0,
        }),
        pixelMatrix: [
          100, 0, 0, 1,
          0, 0, 0, 0,
          0, 0, 1, 0,
          0, 0, 0, -0.5,
        ],
      },
    };

    expect(routeToPath(createTestRoute(), map)).toBe(
      'M200.00 0.00 L133.33 0.00',
    );
  });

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

describe('projection jump filtering', () => {
  it('marks homogeneous projections behind the camera as not in front', () => {
    const map = {
      project: () => ({ x: 12, y: 34 }),
      transform: {
        tileZoom: 10,
        worldSize: 1,
        locationCoordinate: () => ({ x: 0, y: 0 }),
        pixelMatrix: [
          1, 0, 0, 0,
          0, 1, 0, 0,
          0, 0, 1, 0,
          10, 20, 0, -1,
        ],
      },
    };

    expect(projectToScreen(map, [0, 0])).toEqual({
      x: -10,
      y: -20,
      inFront: false,
    });
  });

  it('keeps the last continuous run and drops mirrored clusters', () => {
    const points = [
      { x: 120, y: 300, inFront: true },
      { x: 124, y: 306, inFront: true },
      { x: 5000, y: -4200, inFront: true },
      { x: 700, y: 420, inFront: true },
      { x: 704, y: 424, inFront: true },
      { x: 708, y: 428, inFront: true },
    ];

    expect(filterProjectionJumps(points, 24)).toEqual([
      { x: 700, y: 420, inFront: true },
      { x: 704, y: 424, inFront: true },
      { x: 708, y: 428, inFront: true },
    ]);
  });

  it('drops points outside the safe box before splitting runs', () => {
    const points = [
      { x: -99999, y: 0, inFront: true },
      { x: 10, y: 10, inFront: true },
      { x: 14, y: 14, inFront: true },
    ];

    expect(
      filterProjectionJumps(points, 24, {
        minX: 0,
        minY: 0,
        maxX: 1000,
        maxY: 1000,
      }),
    ).toEqual([
      { x: 10, y: 10, inFront: true },
      { x: 14, y: 14, inFront: true },
    ]);
  });

  it('returns an empty path when no run has two points', () => {
    const points = [
      { x: 10, y: 10, inFront: true },
      { x: 900, y: 900, inFront: true },
      { x: 20, y: 20, inFront: true },
    ];

    expect(filterProjectionJumps(points, 24)).toEqual([]);
  });
});
