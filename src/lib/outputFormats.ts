import type { AspectRatio, ResolutionTier } from '../types';

type SafePadding = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

export type AspectRatioOption = {
  id: AspectRatio;
  name: string;
  description: string;
  /** width / height；同时用于 CSS 画幅和取景换算。 */
  ratio: number;
  cssRatio: string;
  /** 地图全景取景的安全边距，按预览画布宽高比例计算。 */
  safePadding: SafePadding;
};

export type ResolutionTierOption = {
  id: ResolutionTier;
  name: string;
  description: string;
  /** 短边像素数；长边由画幅比例换算并保持偶数。 */
  shortEdge: number;
};

export const ASPECT_RATIO_OPTIONS: AspectRatioOption[] = [
  {
    id: '16:9',
    name: '16:9',
    description: '横屏长视频',
    ratio: 16 / 9,
    cssRatio: '16 / 9',
    safePadding: { top: 0.148, right: 0.0677, bottom: 0.125, left: 0.0625 },
  },
  {
    id: '9:16',
    name: '9:16',
    description: '竖屏短视频',
    ratio: 9 / 16,
    cssRatio: '9 / 16',
    safePadding: { top: 0.16, right: 0.11, bottom: 0.16, left: 0.11 },
  },
  {
    id: '1:1',
    name: '1:1',
    description: '方形画面',
    ratio: 1,
    cssRatio: '1 / 1',
    safePadding: { top: 0.15, right: 0.1, bottom: 0.14, left: 0.1 },
  },
  {
    id: '4:5',
    name: '4:5',
    description: '社交竖版',
    ratio: 4 / 5,
    cssRatio: '4 / 5',
    safePadding: { top: 0.155, right: 0.1, bottom: 0.145, left: 0.1 },
  },
  {
    id: '21:9',
    name: '21:9',
    description: '宽银幕电影感',
    ratio: 21 / 9,
    cssRatio: '21 / 9',
    safePadding: { top: 0.16, right: 0.055, bottom: 0.14, left: 0.05 },
  },
];

export const RESOLUTION_TIER_OPTIONS: ResolutionTierOption[] = [
  { id: '720p', name: '720P', description: '快速预览', shortEdge: 720 },
  { id: '1080p', name: '1080P', description: '推荐输出', shortEdge: 1080 },
  { id: '2k', name: '2K', description: '1440P 高清', shortEdge: 1440 },
  { id: '4k', name: '4K', description: '高性能消耗', shortEdge: 2160 },
];

export const DEFAULT_ASPECT_RATIO: AspectRatio = '16:9';
export const DEFAULT_RESOLUTION_TIER: ResolutionTier = '1080p';

export function getAspectRatioOption(
  aspectRatio: AspectRatio,
): AspectRatioOption {
  return (
    ASPECT_RATIO_OPTIONS.find((option) => option.id === aspectRatio) ??
    ASPECT_RATIO_OPTIONS[0]
  );
}

export function getResolutionTierOption(
  resolutionTier: ResolutionTier,
): ResolutionTierOption {
  return (
    RESOLUTION_TIER_OPTIONS.find((option) => option.id === resolutionTier) ??
    RESOLUTION_TIER_OPTIONS[1]
  );
}

/** 视频编码需要偶数尺寸；比例换算后统一取整到最近的偶数。 */
function toEvenPixel(value: number): number {
  return Math.max(2, Math.round(value / 2) * 2);
}

export function getOutputSize(
  aspectRatio: AspectRatio,
  resolutionTier: ResolutionTier,
): { width: number; height: number } {
  const profile = getAspectRatioOption(aspectRatio);
  const tier = getResolutionTierOption(resolutionTier);

  if (profile.ratio >= 1) {
    const height = tier.shortEdge;
    return { width: toEvenPixel(height * profile.ratio), height };
  }

  const width = tier.shortEdge;
  return { width, height: toEvenPixel(width / profile.ratio) };
}

export function formatOutputSize(
  aspectRatio: AspectRatio,
  resolutionTier: ResolutionTier,
): string {
  const size = getOutputSize(aspectRatio, resolutionTier);
  return `${size.width} × ${size.height}`;
}
