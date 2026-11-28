import type { CameraZoomKeyframe } from './types';

export function sortCameraZoomKeyframes(
  keyframes: CameraZoomKeyframe[],
): CameraZoomKeyframe[] {
  return [...keyframes].sort((left, right) => {
    if (left.seconds !== right.seconds) {
      return left.seconds - right.seconds;
    }

    return left.id.localeCompare(right.id);
  });
}

