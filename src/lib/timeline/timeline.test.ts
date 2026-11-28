import { describe, expect, it } from 'vitest';
import { createItineraryTimeline } from './createTimeline';
import { sampleCameraZoom } from './cameraMotion';
import {
  applyCameraMotion,
  createDwellCameraMotion,
  sampleCameraMotion,
} from './cameraMotion';
import { sampleItineraryTimeline } from './sampleTimeline';
import type { CameraZoomKeyframe } from './types';

function createTimelineStops() {
  return [
    { placeId: 'a', distanceKm: 0, pauseSeconds: 0 },
    { placeId: 'b', distanceKm: 50, pauseSeconds: 0 },
    { placeId: 'c', distanceKm: 100, pauseSeconds: 0 },
  ];
}

describe('itinerary timeline', () => {
  it('builds a station sequence within the fixed duration', () => {
    const timeline = createItineraryTimeline({
      durationSeconds: 10,
      totalDistanceKm: 100,
      stops: createTimelineStops(),
    });

    expect(timeline.travelSeconds).toBeCloseTo(10, 5);
    expect(timeline.dwellSeconds).toBe(0);
    expect(timeline.segments.map((segment) => segment.kind)).toEqual([
      'dwell',
      'travel',
      'dwell',
      'travel',
      'dwell',
    ] as string[]);
    expect(timeline.segments.at(-1)?.endSeconds).toBeCloseTo(10, 5);
  });

  it('freezes route progress during a configured dwell', () => {
    const timeline = createItineraryTimeline({
      durationSeconds: 10,
      totalDistanceKm: 100,
      stops: [
        { placeId: 'a', distanceKm: 0, pauseSeconds: 0 },
        { placeId: 'b', distanceKm: 50, pauseSeconds: 1 },
        { placeId: 'c', distanceKm: 100, pauseSeconds: 2 },
      ],
    });

    const dwellSegment = timeline.segments.find((segment) =>
      segment.id === 'dwell:b'
    );
    expect(dwellSegment).toBeDefined();
    expect(dwellSegment?.durationSeconds).toBeCloseTo(1, 5);
    expect(dwellSegment?.startDistanceKm).toBe(50);
    expect(dwellSegment?.endDistanceKm).toBe(50);

    const sample = sampleItineraryTimeline(
      timeline,
      dwellSegment!.startSeconds + dwellSegment!.durationSeconds / 2,
    );
    expect(sample.isDwelling).toBe(true);
    expect(sample.activePlaceId).toBe('b');
    expect(sample.routeDistanceKm).toBe(50);
  });

  it('creates editable dwell segments for the first and last places', () => {
    const timeline = createItineraryTimeline({
      durationSeconds: 12,
      totalDistanceKm: 100,
      stops: [
        { placeId: 'a', distanceKm: 0, pauseSeconds: 1 },
        { placeId: 'b', distanceKm: 100, pauseSeconds: 2 },
      ],
    });

    expect(timeline.segments.filter((segment) => segment.kind === 'dwell')).toEqual([
      expect.objectContaining({
        id: 'dwell:a',
        placeId: 'a',
        durationSeconds: 1,
      }),
      expect.objectContaining({
        id: 'dwell:b',
        placeId: 'b',
        durationSeconds: 2,
      }),
    ]);
  });

  it('compresses excessive dwell time while preserving the fixed duration', () => {
    const timeline = createItineraryTimeline({
      durationSeconds: 5,
      totalDistanceKm: 100,
      stops: [
        { placeId: 'a', distanceKm: 0, pauseSeconds: 6 },
        { placeId: 'b', distanceKm: 100, pauseSeconds: 4 },
      ],
    });

    expect(timeline.requestedDwellSeconds).toBe(10);
    expect(timeline.dwellSeconds).toBeCloseTo(4.9, 5);
    expect(timeline.travelSeconds).toBeCloseTo(0.1, 5);
    expect(timeline.segments.at(-1)?.endSeconds).toBeCloseTo(5, 5);
  });

  it('keeps elapsed and route values clamped at both timeline ends', () => {
    const timeline = createItineraryTimeline({
      durationSeconds: 8,
      totalDistanceKm: 80,
      stops: createTimelineStops(),
    });

    expect(sampleItineraryTimeline(timeline, -1).routeDistanceKm).toBe(0);
    expect(sampleItineraryTimeline(timeline, 9)).toEqual(
      expect.objectContaining({
        elapsedSeconds: 8,
        travelProgress: 1,
        segmentKind: 'dwell',
      }),
    );
  });
});

describe('camera zoom keyframes', () => {
  const keyframes: CameraZoomKeyframe[] = [
    { id: 'a', seconds: 1, zoom: 8, easing: 'linear' },
    { id: 'b', seconds: 5, zoom: 10, easing: 'smooth' },
    { id: 'c', seconds: 9, zoom: 12, easing: 'hold' },
    { id: 'd', seconds: 13, zoom: 7, easing: 'linear' },
  ];

  it('holds edge values before and after the track', () => {
    expect(sampleCameraZoom(keyframes, 0)).toBe(8);
    expect(sampleCameraZoom(keyframes, 20)).toBe(7);
  });

  it('interpolates linear and eased spans without advancing a hold', () => {
    expect(sampleCameraZoom(keyframes, 3)).toBe(9);
    expect(sampleCameraZoom(keyframes, 7)).toBeCloseTo(11, 5);
    expect(sampleCameraZoom(keyframes, 11)).toBe(12);
  });

  it('returns null when the project has no custom camera track', () => {
    expect(sampleCameraZoom([], 3)).toBeNull();
  });
});

describe('manual timeline timing', () => {
  it('derives total duration from explicit leg durations and dwell', () => {
    const timeline = createItineraryTimeline({
      durationSeconds: 10,
      totalDistanceKm: 100,
      stops: [
        { placeId: 'a', distanceKm: 0, pauseSeconds: 0 },
        { placeId: 'b', distanceKm: 50, pauseSeconds: 1 },
        { placeId: 'c', distanceKm: 100, pauseSeconds: 0 },
      ],
      timingMode: 'manual',
      legDurationOverrides: {
        'leg:a:b': 2,
        'leg:b:c': 4,
      },
    });

    expect(timeline.timingMode).toBe('manual');
    expect(timeline.durationSeconds).toBeCloseTo(8, 5);
    expect(timeline.travelSeconds).toBeCloseTo(
      (6 / 7) * 8,
      5,
    );
    expect(timeline.dwellSeconds).toBeCloseTo((1 / 7) * 8, 5);

    const manualLeg = timeline.segments.find(
      (segment) => segment.id === 'leg:b:c',
    );
    expect(manualLeg?.durationSeconds).toBeCloseTo((4 / 7) * 8, 5);
  });

  it('falls back to the default duration for legs without an override', () => {
    const timeline = createItineraryTimeline({
      durationSeconds: 10,
      totalDistanceKm: 100,
      stops: [
        { placeId: 'a', distanceKm: 0, pauseSeconds: 0 },
        { placeId: 'b', distanceKm: 100, pauseSeconds: 0 },
      ],
      timingMode: 'manual',
    });

    expect(timeline.travelSeconds).toBeCloseTo(8, 5);
  });

  it('enforces an eight second minimum when manual durations are shorter', () => {
    const timeline = createItineraryTimeline({
      durationSeconds: 5,
      totalDistanceKm: 100,
      stops: [
        { placeId: 'a', distanceKm: 0, pauseSeconds: 0 },
        { placeId: 'b', distanceKm: 100, pauseSeconds: 0 },
      ],
      timingMode: 'manual',
      legDurationOverrides: {
        'leg:a:b': 5.5,
      },
    });

    expect(timeline.durationSeconds).toBeCloseTo(8, 5);
    expect(timeline.travelSeconds).toBeCloseTo(8, 5);
  });
});

describe('advanced camera motion', () => {
  const keyframes = [
    {
      id: 'a',
      seconds: 1,
      zoom: 8,
      pitch: 30,
      bearing: 0,
      center: { lng: 116, lat: 39 },
      easing: 'easeInOut' as const,
    },
    {
      id: 'b',
      seconds: 5,
      zoom: 12,
      pitch: 40,
      bearing: 20,
      center: { lng: 118, lat: 41 },
      easing: 'linear' as const,
    },
  ];

  it('interpolates zoom, pitch, bearing and center together', () => {
    const motion = sampleCameraMotion(keyframes, 3);

    expect(motion).toEqual({
      zoom: 10,
      pitch: 35,
      bearing: 10,
      center: { lng: 117, lat: 40 },
    });
  });

  it('applies motion while preserving fields that are not overridden', () => {
    const camera = applyCameraMotion(
      {
        center: { lng: 100, lat: 20 },
        zoom: 9,
        bearing: 180,
        pitch: 20,
      },
      { zoom: 11 },
    );

    expect(camera).toEqual({
      center: { lng: 100, lat: 20 },
      zoom: 11,
      bearing: 180,
      pitch: 20,
    });
  });

  it('creates deterministic micro motion only during dwell segments', () => {
    const timeline = createItineraryTimeline({
      durationSeconds: 10,
      totalDistanceKm: 100,
      stops: [
        { placeId: 'a', distanceKm: 0, pauseSeconds: 2 },
        { placeId: 'b', distanceKm: 100, pauseSeconds: 0 },
      ],
    });

    expect(createDwellCameraMotion(timeline, 1)).not.toBeNull();
    expect(createDwellCameraMotion(timeline, 6)).toBeNull();
  });
});
