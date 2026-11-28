import { sampleItineraryTimeline } from './sampleTimeline';
import { sortCameraZoomKeyframes } from './cameraZoom';
import type {
  CameraLngLat,
  CameraZoomEasing,
  CameraZoomKeyframe,
  ItineraryTimeline,
  TimelineSample,
} from './types';

export type CameraMotionOverride = {
  zoom?: number;
  pitch?: number;
  bearing?: number;
  center?: CameraLngLat;
};

export type CameraInstructionLike = {
  center: { lng: number; lat: number };
  zoom: number;
  bearing: number;
  pitch: number;
};

export type DwellCameraMotion = {
  zoomDelta: number;
  bearingDelta: number;
  pitchDelta: number;
};

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

export function getEasingProgress(
  progress: number,
  easing: CameraZoomEasing,
) {
  const safeProgress = clamp(progress, 0, 1);

  switch (easing) {
    case 'smooth':
      return safeProgress * safeProgress * (3 - 2 * safeProgress);
    case 'easeIn':
      return safeProgress ** 3;
    case 'easeOut':
      return 1 - (1 - safeProgress) ** 3;
    case 'easeInOut':
      return safeProgress < 0.5
        ? 4 * safeProgress ** 3
        : 1 - (-2 * safeProgress + 2) ** 3 / 2;
    case 'hold':
      return 0;
    default:
      return safeProgress;
  }
}

function sampleNumberTrack<T>(
  sortedKeyframes: T[],
  elapsedSeconds: number,
  getSeconds: (item: T) => number,
  getValue: (item: T) => number | undefined,
  getEasing: (item: T) => CameraZoomEasing,
) {
  const values = sortedKeyframes.filter(
    (keyframe) => Number.isFinite(getValue(keyframe)),
  );

  if (values.length === 0) {
    return null;
  }

  if (elapsedSeconds <= getSeconds(values[0])) {
    return getValue(values[0])!;
  }

  const last = values.at(-1)!;
  if (elapsedSeconds >= getSeconds(last)) {
    return getValue(last)!;
  }

  let nextIndex = values.findIndex(
    (keyframe) => getSeconds(keyframe) >= elapsedSeconds,
  );
  if (nextIndex <= 0) {
    nextIndex = 1;
  }

  const previous = values[nextIndex - 1];
  const next = values[nextIndex];
  const previousValue = getValue(previous)!;
  const nextValue = getValue(next)!;

  if (getEasing(previous) === 'hold') {
    return previousValue;
  }

  const duration = getSeconds(next) - getSeconds(previous);
  if (duration <= 0) {
    return previousValue;
  }

  const progress = getEasingProgress(
    (elapsedSeconds - getSeconds(previous)) / duration,
    getEasing(previous),
  );

  return previousValue + (nextValue - previousValue) * progress;
}

export function sampleCameraMotion(
  unsortedKeyframes: CameraZoomKeyframe[],
  elapsedSeconds: number,
): CameraMotionOverride | null {
  const keyframes = sortCameraZoomKeyframes(unsortedKeyframes);
  if (keyframes.length === 0) {
    return null;
  }

  const zoom = sampleNumberTrack(
    keyframes,
    elapsedSeconds,
    (keyframe) => keyframe.seconds,
    (keyframe) => keyframe.zoom,
    (keyframe) => keyframe.easing,
  );
  const pitch = sampleNumberTrack(
    keyframes,
    elapsedSeconds,
    (keyframe) => keyframe.seconds,
    (keyframe) => keyframe.pitch,
    (keyframe) => keyframe.easing,
  );
  const bearing = sampleNumberTrack(
    keyframes,
    elapsedSeconds,
    (keyframe) => keyframe.seconds,
    (keyframe) => keyframe.bearing,
    (keyframe) => keyframe.easing,
  );

  const centerFrames = keyframes.filter(
    (keyframe) => keyframe.center !== undefined,
  );
  let center: CameraLngLat | undefined;

  if (centerFrames.length > 0) {
    if (elapsedSeconds <= centerFrames[0].seconds) {
      center = centerFrames[0].center;
    } else {
      const last = centerFrames.at(-1)!;
      if (elapsedSeconds >= last.seconds) {
        center = last.center;
      } else {
        let nextIndex = centerFrames.findIndex(
          (keyframe) => keyframe.seconds >= elapsedSeconds,
        );
        if (nextIndex <= 0) {
          nextIndex = 1;
        }

        const previous = centerFrames[nextIndex - 1];
        const next = centerFrames[nextIndex];
        const duration = next.seconds - previous.seconds;
        const progress = duration > 0
          ? getEasingProgress(
            (elapsedSeconds - previous.seconds) / duration,
            previous.easing,
          )
          : 0;

        center = {
          lng: previous.center!.lng +
            (next.center!.lng - previous.center!.lng) * progress,
          lat: previous.center!.lat +
            (next.center!.lat - previous.center!.lat) * progress,
        };
      }
    }
  }

  if (
    zoom === null &&
    pitch === null &&
    bearing === null &&
    center === undefined
  ) {
    return null;
  }

  return {
    zoom: zoom ?? undefined,
    pitch: pitch ?? undefined,
    bearing: bearing ?? undefined,
    center,
  };
}

export function sampleCameraZoom(
  unsortedKeyframes: CameraZoomKeyframe[],
  elapsedSeconds: number,
): number | null {
  const motion = sampleCameraMotion(unsortedKeyframes, elapsedSeconds);
  return motion?.zoom ?? null;
}

/** 停留时的确定性微动；不引入随机值，保证预览和导出一致。 */
export function createDwellCameraMotion(
  timeline: ItineraryTimeline,
  elapsedSeconds: number,
): DwellCameraMotion | null {
  const sample: TimelineSample = sampleItineraryTimeline(timeline, elapsedSeconds);
  if (!sample.isDwelling) {
    return null;
  }

  const phase = (elapsedSeconds * Math.PI * 2) / 4.8;

  return {
    zoomDelta: 0.045 * Math.sin(phase),
    bearingDelta: 0.35 * Math.sin(phase * 0.72),
    pitchDelta: 0.18 * Math.sin(phase * 0.53),
  };
}

export function applyCameraMotion(
  base: CameraInstructionLike,
  override: CameraMotionOverride | null,
  dwellMotion: DwellCameraMotion | null = null,
): CameraInstructionLike {
  const zoom = override?.zoom ??
    base.zoom + (dwellMotion?.zoomDelta ?? 0);
  const bearing = override?.bearing ??
    base.bearing + (dwellMotion?.bearingDelta ?? 0);
  const pitch = clamp(
    override?.pitch ?? base.pitch + (dwellMotion?.pitchDelta ?? 0),
    0,
    85,
  );

  return {
    center: override?.center ?? base.center,
    zoom,
    bearing,
    pitch,
  };
}
