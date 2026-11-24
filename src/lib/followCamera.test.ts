import { describe, expect, it } from 'vitest';
import * as turf from '@turf/turf';
import { createRouteSampler } from './geo';
import {
  FOLLOW_CAMERA_BEARING,
  createFollowCameraPath,
  sampleFollowCameraCenter,
  sampleSmoothedElevation,
} from './followCamera';
import type { RouteLine } from '../types';

function createStraightRoute(): RouteLine {
  return turf.lineString([
    [0, 0],
    [1, 0],
    [2, 0],
  ]) as RouteLine;
}

describe('follow camera path', () => {
  it('returns null when there is no drivable distance', () => {
    const empty = turf.lineString([
      [0, 0],
      [0, 0],
    ]) as RouteLine;

    expect(createFollowCameraPath(createRouteSampler(empty), {
      followZoom: 8,
      viewportWidth: 1920,
      viewportHeight: 1080,
    })).toBeNull();
  });

  it('generates ordered stations and samples the same path deterministically', () => {
    const sampler = createRouteSampler(createStraightRoute());
    const path = createFollowCameraPath(sampler, {
      followZoom: 8,
      viewportWidth: 1920,
      viewportHeight: 1080,
      stationCount: 120,
    });

    expect(path).not.toBeNull();
    expect(path?.stations).toHaveLength(120);
    expect(path?.stations[0].distanceKm).toBe(0);
    expect(path?.stations.at(-1)?.distanceKm).toBeCloseTo(sampler.totalDistanceKm, 5);

    const targetDistance = sampler.totalDistanceKm / 2;
    const first = sampleFollowCameraCenter(path!, targetDistance);
    const second = sampleFollowCameraCenter(path!, targetDistance);
    expect(first.lng).toBeCloseTo(second.lng, 8);
    expect(first.lat).toBeCloseTo(second.lat, 8);
  });

  it('samples a matching smoothed elevation profile', () => {
    const sampler = createRouteSampler(createStraightRoute());
    const path = createFollowCameraPath(sampler, {
      followZoom: 8,
      viewportWidth: 1920,
      viewportHeight: 1080,
      stationCount: 120,
    })!;
    path.elevationProfile = path.stations.map((_, index) => index);

    expect(sampleSmoothedElevation(path, 0)).toBe(0);
    expect(sampleSmoothedElevation(path, path.totalDistanceKm)).toBe(
      path.stations.length - 1,
    );
  });

  it('uses the fixed follow bearing contract', () => {
    expect(FOLLOW_CAMERA_BEARING).toBe(0);
  });
});
