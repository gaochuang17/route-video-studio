export const CAMERA_DESIGN_WIDTH = 1080;

export function getCameraResolutionScale(renderWidth: number) {
  if (!Number.isFinite(renderWidth) || renderWidth <= 0) {
    return 1;
  }

  return renderWidth / CAMERA_DESIGN_WIDTH;
}

/**
 * Keyframe zoom is authored against the 1080-wide design viewport.
 * Convert it before applying the value to a preview or export canvas.
 */
export function toRenderZoom(
  logicalZoom: number,
  renderWidth: number,
) {
  return logicalZoom + Math.log2(getCameraResolutionScale(renderWidth));
}

export function toRenderCamera<Value extends { zoom: number }>(
  camera: Value,
  renderWidth: number,
) {
  return {
    ...camera,
    zoom: camera.zoom + Math.log2(getCameraResolutionScale(renderWidth)),
  };
}

export function getLogicalViewport(
  aspectRatio: number,
) {
  const width = CAMERA_DESIGN_WIDTH;
  const ratio = Number.isFinite(aspectRatio) && aspectRatio > 0
    ? aspectRatio
    : 16 / 9;

  return { width, height: width / ratio };
}
