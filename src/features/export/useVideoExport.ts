import { useCallback, useRef, useState } from 'react';
import { createDefaultExportSettings } from '../../lib/exportConfig';
import type { ExportSnapshot } from '../../lib/exportSnapshot';
import {
  DEFAULT_ASPECT_RATIO,
  DEFAULT_RESOLUTION_TIER,
} from '../../lib/outputFormats';
import type { AspectRatio, ResolutionTier } from '../../types';

type ExportPhase = 'idle' | 'preparing' | 'rendering' | 'completed' | 'cancelled' | 'failed';

type ExportProgress = {
  phase: ExportPhase;
  currentFrame: number;
  totalFrames: number;
  message?: string;
};

const INITIAL_PROGRESS: ExportProgress = {
  phase: 'idle',
  currentFrame: 0,
  totalFrames: 0,
};

export function useVideoExport() {
  const [open, setOpen] = useState(false);
  const [progress, setProgress] = useState<ExportProgress>(INITIAL_PROGRESS);
  const [settings, setSettings] = useState(() =>
    createDefaultExportSettings(DEFAULT_ASPECT_RATIO, DEFAULT_RESOLUTION_TIER),
  );
  const abortRef = useRef<AbortController | null>(null);

  const openExport = useCallback(
    (aspectRatio: AspectRatio, resolutionTier: ResolutionTier) => {
      setSettings((current) => ({
        ...current,
        aspectRatio,
        resolutionTier,
      }));
      setProgress(INITIAL_PROGRESS);
      setOpen(true);
    },
    [],
  );

  const closeExport = useCallback(() => {
    if (
      progress.phase !== 'preparing' &&
      progress.phase !== 'rendering'
    ) {
      setOpen(false);
    }
  }, [progress.phase]);

  const cancelExport = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const startExport = useCallback(async (snapshot: ExportSnapshot) => {
    const controller = new AbortController();
    abortRef.current = controller;
    setProgress({
      phase: 'preparing',
      currentFrame: 0,
      totalFrames: 0,
    });

    try {
      const { exportRouteToVideo } = await import(
        '../../lib/exportRenderer'
      );
      const result = await exportRouteToVideo({
        snapshot,
        signal: controller.signal,
        onStage: (message, currentFrame, totalFrames) => {
          setProgress({
            phase: 'preparing',
            currentFrame,
            totalFrames,
            message,
          });
        },
        onFrame: (currentFrame, totalFrames) => {
          setProgress({
            phase: 'rendering',
            currentFrame,
            totalFrames,
          });
        },
      });

      const url = URL.createObjectURL(result.blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = result.fileName;
      link.click();
      URL.revokeObjectURL(url);
      setProgress({
        phase: 'completed',
        currentFrame: 0,
        totalFrames: 0,
      });
    } catch (error) {
      const aborted = error instanceof DOMException && error.name === 'AbortError';
      setProgress({
        phase: aborted ? 'cancelled' : 'failed',
        currentFrame: 0,
        totalFrames: 0,
        message: aborted
          ? undefined
          : error instanceof Error
            ? error.message
            : '导出过程中出现未知错误。',
      });
    } finally {
      abortRef.current = null;
    }
  }, []);

  return {
    open,
    progress,
    settings,
    setSettings,
    openExport,
    closeExport,
    cancelExport,
    startExport,
  };
}

export type { ExportProgress };
