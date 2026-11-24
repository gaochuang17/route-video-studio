import { describe, expect, it } from 'vitest';
import {
  createDefaultExportSettings,
  createExportFileName,
  getExportBitrateBps,
  getExportEstimates,
  getExportFrameCount,
} from './exportConfig';

describe('export configuration', () => {
  it('rounds duration up to complete frames', () => {
    expect(getExportFrameCount(10, 30)).toBe(300);
    expect(getExportFrameCount(10.02, 30)).toBe(301);
  });

  it('estimates size from bitrate and duration', () => {
    const settings = createDefaultExportSettings('16:9', '1080p');
    const estimates = getExportEstimates(10, settings);

    expect(estimates.frameCount).toBe(300);
    expect(estimates.bitrateBps).toBe(getExportBitrateBps(settings));
    expect(estimates.estimatedBytes).toBe(
      Math.ceil((estimates.bitrateBps * 10) / 8),
    );
  });

  it('creates a safe output filename', () => {
    const settings = createDefaultExportSettings('16:9', '1080p');

    expect(createExportFileName('北京/上海', settings)).toBe(
      '北京-上海-1920x1080-30fps.mp4',
    );
  });
});
