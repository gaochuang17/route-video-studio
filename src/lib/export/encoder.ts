import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import {
  ArrayBufferTarget as WebmArrayBufferTarget,
  Muxer as WebmMuxer,
} from 'webm-muxer';
import { createVideoEncoderConfig } from '../exportConfig';
import type { ExportSettings } from '../exportConfig';

export type OutputPixelSize = {
  width: number;
  height: number;
};

export type ExportEncoderPipeline = {
  encoder: VideoEncoder;
  getEncoderError: () => Error | null;
  addVideoChunk: (
    chunk: EncodedVideoChunk,
    metadata?: EncodedVideoChunkMetadata,
  ) => void;
  finalize: () => void;
  getBlob: (settings: ExportSettings) => Blob;
  closeEncoder: () => void;
};

export function createExportEncoder(
  settings: ExportSettings,
  codec: string,
  outputSize: OutputPixelSize,
): ExportEncoderPipeline {
  const muxer = settings.format === 'mp4'
    ? new Muxer({
      target: new ArrayBufferTarget(),
      video: {
        codec: 'avc',
        width: outputSize.width,
        height: outputSize.height,
        frameRate: settings.fps,
      },
      fastStart: 'in-memory',
    })
    : new WebmMuxer({
      target: new WebmArrayBufferTarget(),
      video: {
        codec: codec.includes('vp8') ? 'V_VP8' : 'V_VP9',
        width: outputSize.width,
        height: outputSize.height,
        frameRate: settings.fps,
      },
      type: 'webm',
    });
  let encoderError: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, metadata) => muxer.addVideoChunk(chunk, metadata),
    error: (error) => {
      encoderError = error;
    },
  });
  encoder.configure(createVideoEncoderConfig(settings, codec));

  return {
    encoder,
    getEncoderError: () => encoderError,
    addVideoChunk: (chunk, metadata) => muxer.addVideoChunk(chunk, metadata),
    finalize: () => muxer.finalize(),
    getBlob: (currentSettings) => {
      const target = muxer.target as ArrayBufferTarget | WebmArrayBufferTarget;
      return new Blob([target.buffer], {
        type: currentSettings.format === 'mp4'
          ? 'video/mp4'
          : 'video/webm',
      });
    },
    closeEncoder: () => {
      if (encoder.state !== 'closed') {
        encoder.close();
      }
    },
  };
}
