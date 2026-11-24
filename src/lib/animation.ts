export type EasingFunction = (value: number) => number;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Port of Remotion's cubic-bezier easing. The curve parameter is solved for
 * x first, then the matching y value becomes the eased output.
 */
export function cubicBezier(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): EasingFunction {
  const bezier = (parameter: number) => {
    const inverse = 1 - parameter;
    const a = 3 * inverse * inverse * parameter;
    const b = 3 * inverse * parameter * parameter;
    const c = parameter * parameter * parameter;

    return {
      x: a * x1 + b * x2 + c,
      y: a * y1 + b * y2 + c,
    };
  };

  return (value) => {
    const time = clamp01(value);

    let low = 0;
    let high = 1;
    let parameter = time;

    for (let index = 0; index < 24; index += 1) {
      const current = bezier(parameter);
      const difference = current.x - time;

      if (Math.abs(difference) < 0.000001) {
        break;
      }

      if (difference > 0) {
        high = parameter;
      } else {
        low = parameter;
      }

      parameter = (low + high) / 2;
    }

    return bezier(parameter).y;
  };
}

export type InterpolateOptions = {
  easing?: EasingFunction;
};

/** Clamp-only port of Remotion interpolate() for the ranges used in this app. */
export function interpolateClamped(
  value: number,
  inputRange: [number, number],
  outputRange: [number, number],
  options: InterpolateOptions = {},
): number {
  const [inputStart, inputEnd] = inputRange;
  const [outputStart, outputEnd] = outputRange;

  if (inputEnd === inputStart) {
    return outputStart;
  }

  const linear = (value - inputStart) / (inputEnd - inputStart);
  const eased = options.easing
    ? options.easing(linear)
    : clamp01(linear);

  return outputStart + (outputEnd - outputStart) * clamp01(eased);
}

export const easeTravel = cubicBezier(0.36, 0.08, 0.64, 0.92);
export const easeOutCubic = (value: number) =>
  1 - (1 - clamp01(value)) ** 3;

const TRAVEL_LEAD_SECONDS = 0.35;
const TRAVEL_TAIL_SECONDS = 0.55;

/** Turn clock time into the 0-1 progress consumed by route geometry. */
export function calculateTravelProgress(
  elapsedSeconds: number,
  durationSeconds: number,
): number {
  const start = TRAVEL_LEAD_SECONDS;
  const end = Math.max(
    start + 0.001,
    durationSeconds - TRAVEL_TAIL_SECONDS,
  );

  return easeTravel(
    (elapsedSeconds - start) / (end - start),
  );
}

const CLOUD_DRIFT_INTERVAL_SECONDS = 6;
const CLOUD_DRIFT_X = 0.006;
const CLOUD_DRIFT_Y = 0.006;

/** Clouds keep one physical direction and speed regardless of video duration. */
export function calculateCloudDrift(elapsedSeconds: number) {
  const timeScale = elapsedSeconds / CLOUD_DRIFT_INTERVAL_SECONDS;

  return {
    x: CLOUD_DRIFT_X * timeScale,
    y: CLOUD_DRIFT_Y * timeScale,
  };
}
