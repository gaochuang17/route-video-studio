import type {
  AspectRatio,
  ResolutionTier,
} from '../types';
import { getOutputSize } from './outputFormats';

export type ExportFormat = 'mp4' | 'webm';
export type ExportQuality = 'standard' | 'high' | 'ultra';
export type ExportPhase =
  | 'idle'
  | 'preparing'
  | 'rendering'
  | 'completed'
  | 'cancelled'
  | 'failed';

export type ExportSettings = {
  aspectRatio: AspectRatio;
  resolutionTier: ResolutionTier;
  fps: 24 | 30 | 60;
  quality: ExportQuality;
  format: ExportFormat;
};

export type ExportEstimates = {
  durationSeconds: number;
  frameCount: number;
  bitrateBps: number;
  estimatedBytes: number;
};

export type ExportCapability = {
  webCodecsSupported: boolean;
  secureContextSupported: boolean;
  mp4Supported: boolean;
  webmSupported: boolean;
  reason?: string;
};

export type ExportErrorCode =
  | 'browser-unsupported'
  | 'codec-unsupported'
  | 'webgl-lost'
  | 'basemap-failed'
  | 'route-missing'
  | 'font-failed'
  | 'memory-pressure'
  | 'cancelled'
  | 'unknown';

export const EXPORT_FORMAT_OPTIONS: Array<{
  id: ExportFormat;
  name: string;
  description: string;
}> = [
  { id: 'mp4', name: 'MP4', description: 'H.264 · 兼容性最好' },
  { id: 'webm', name: 'WebM', description: 'VP9 · 浏览器备选' },
];

export const EXPORT_QUALITY_OPTIONS: Array<{
  id: ExportQuality;
  name: string;
  description: string;
}> = [
  { id: 'standard', name: '标准', description: '均衡速度和清晰度' },
  { id: 'high', name: '高', description: '细节更多，文件更大' },
  { id: 'ultra', name: '超高', description: '适合后期剪辑和存档' },
];

export const EXPORT_FPS_OPTIONS: Array<ExportSettings['fps']> = [24, 30, 60];

export function createDefaultExportSettings(
  aspectRatio: AspectRatio,
  resolutionTier: ResolutionTier,
): ExportSettings {
  return {
    aspectRatio,
    resolutionTier,
    fps: 30,
    quality: 'standard',
    format: 'mp4',
  };
}

export function getExportFrameCount(
  durationSeconds: number,
  fps: ExportSettings['fps'],
): number {
  const safeDuration = Math.max(0, durationSeconds);
  return Math.max(1, Math.ceil(safeDuration * fps));
}

export function getExportBitrateBps(settings: ExportSettings): number {
  const { width, height } = getOutputSize(
    settings.aspectRatio,
    settings.resolutionTier,
  );
  const pixelRate = width * height * settings.fps;
  const qualityFactor =
    settings.quality === 'ultra' ? 0.44 : settings.quality === 'high' ? 0.28 : 0.16;

  return Math.round(
    Math.min(120_000_000, Math.max(2_000_000, pixelRate * qualityFactor)),
  );
}

export function getExportEstimates(
  durationSeconds: number,
  settings: ExportSettings,
): ExportEstimates {
  const frameCount = getExportFrameCount(durationSeconds, settings.fps);
  const bitrateBps = getExportBitrateBps(settings);

  return {
    durationSeconds: Math.max(0, durationSeconds),
    frameCount,
    bitrateBps,
    estimatedBytes: Math.ceil((bitrateBps * Math.max(0, durationSeconds)) / 8),
  };
}

function getExportCodecCandidates(format: ExportFormat): string[] {
  if (format === 'mp4') {
    // Level 5.1 覆盖 4K 常规场景；较低 level 作为浏览器回退。
    return ['avc1.640033', 'avc1.640028'];
  }

  return ['vp09.00.10.08', 'vp8'];
}

/** 第 10 项编码器可以直接使用这里通过检测的 codec 配置。 */
export function createVideoEncoderConfig(
  settings: ExportSettings,
  codec: string,
): VideoEncoderConfig {
  const { width, height } = getOutputSize(
    settings.aspectRatio,
    settings.resolutionTier,
  );

  return {
    codec,
    width,
    height,
    bitrate: getExportBitrateBps(settings),
    framerate: settings.fps,
    latencyMode: 'quality',
  };
}

async function isEncoderConfigSupported(
  settings: ExportSettings,
  codec: string,
): Promise<boolean> {
  try {
    const support = await VideoEncoder.isConfigSupported(
      createVideoEncoderConfig(settings, codec),
    );
    return Boolean(support?.supported);
  } catch {
    return false;
  }
}

export async function detectExportCapabilities(
  settings: ExportSettings,
): Promise<ExportCapability> {
  const secureContextSupported = typeof window !== 'undefined' && window.isSecureContext;
  const webCodecsSupported =
    secureContextSupported &&
    typeof window !== 'undefined' &&
    typeof window.VideoEncoder === 'function' &&
    typeof window.VideoFrame === 'function';

  if (!webCodecsSupported) {
    return {
      webCodecsSupported: false,
      secureContextSupported,
      mp4Supported: false,
      webmSupported: false,
      reason: secureContextSupported
        ? '当前浏览器不支持 WebCodecs。'
        : 'WebCodecs 需要HTTPS或本地安全环境。',
    };
  }

  const mp4Supported = await getExportCodecCandidates('mp4').reduce(
    async (supported, codec) =>
      (await supported) || (await isEncoderConfigSupported(settings, codec)),
    Promise.resolve(false),
  );
  const webmSupported = await getExportCodecCandidates('webm').reduce(
    async (supported, codec) =>
      (await supported) || (await isEncoderConfigSupported(settings, codec)),
    Promise.resolve(false),
  );

  return {
    webCodecsSupported,
    secureContextSupported,
    mp4Supported,
    webmSupported,
    reason:
      mp4Supported || webmSupported
        ? undefined
        : '当前浏览器没有可用的 H.264 或 VP9 编码器。',
  };
}

export async function findSupportedExportCodec(
  settings: ExportSettings,
): Promise<string | null> {
  for (const codec of getExportCodecCandidates(settings.format)) {
    if (await isEncoderConfigSupported(settings, codec)) {
      return codec;
    }
  }

  return null;
}

export function createExportFileName(
  projectName: string,
  settings: ExportSettings,
): string {
  const { width, height } = getOutputSize(
    settings.aspectRatio,
    settings.resolutionTier,
  );
  const safeName = projectName.trim().replace(/[\\/:*?"<>|]+/g, '-') || 'travel-route';
  const extension = settings.format === 'mp4' ? 'mp4' : 'webm';

  return `${safeName}-${width}x${height}-${settings.fps}fps.${extension}`;
}
