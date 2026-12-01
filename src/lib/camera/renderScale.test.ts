import { describe, expect, it } from 'vitest';
import {
  getCameraResolutionScale,
  getLogicalViewport,
  toRenderCamera,
  toRenderZoom,
} from './renderScale';

describe('camera render scale', () => {
  it('keeps authored keyframe zoom independent of output resolution', () => {
    expect(toRenderZoom(10, 540)).toBe(9);
    expect(toRenderZoom(10, 1080)).toBe(10);
    expect(toRenderZoom(10, 2160)).toBe(11);
    expect(toRenderZoom(10, 4320)).toBe(12);
    expect(toRenderCamera({ zoom: 10, bearing: 45 }, 1920)).toEqual({
      zoom: 10 + Math.log2(1920 / 1080),
      bearing: 45,
    });
  });

  it('uses one design viewport for preview and export camera paths', () => {
    const wide = getLogicalViewport(16 / 9);
    const vertical = getLogicalViewport(9 / 16);

    expect(wide).toEqual({ width: 1080, height: 607.5 });
    expect(vertical).toEqual({ width: 1080, height: 1920 });
    expect(getCameraResolutionScale(0)).toBe(1);
  });
});
