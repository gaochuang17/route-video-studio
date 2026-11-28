import { useCallback, useEffect, useRef, useState } from 'react';
import type { RouteLine } from '../../../types';

type UsePlaybackClockOptions = {
  routeLine: RouteLine | null;
  durationSeconds: number;
  onRouteChange: () => void;
  onManualSeek: () => void;
};

export function usePlaybackClock({
  routeLine,
  durationSeconds,
  onRouteChange,
  onManualSeek,
}: UsePlaybackClockOptions) {
  const progressRef = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [playbackToken, setPlaybackToken] = useState(0);

  const resetProgress = useCallback(() => {
    progressRef.current = 0;
    setProgress(0);
  }, []);

  const seekProgress = useCallback(
    (nextProgress: number) => {
      progressRef.current = nextProgress;
      setProgress(nextProgress);
      setPlaying(false);
      onManualSeek();
    },
    [onManualSeek],
  );

  const seekSeconds = useCallback(
    (nextSeconds: number) => {
      const safeDuration = Math.max(0.001, durationSeconds);
      const nextProgress = Math.min(
        1,
        Math.max(0, nextSeconds / safeDuration),
      );

      seekProgress(nextProgress);
    },
    [durationSeconds, seekProgress],
  );

  const togglePlay = useCallback(() => {
    if (!routeLine) {
      return;
    }

    if (progress >= 1) {
      resetProgress();
      onManualSeek();
    }

    setPlaying((value) => !value);
  }, [
    onManualSeek,
    progress,
    resetProgress,
    routeLine,
  ]);

  const restart = useCallback(() => {
    resetProgress();
    setPlaying(Boolean(routeLine));
    setPlaybackToken((value) => value + 1);
    onManualSeek();
  }, [onManualSeek, resetProgress, routeLine]);

  useEffect(() => {
    resetProgress();
    onRouteChange();

    if (routeLine) {
      setPlaying(true);
    } else {
      setPlaying(false);
    }
  }, [onRouteChange, resetProgress, routeLine]);

  useEffect(() => {
    if (!playing || !routeLine) {
      return;
    }

    let timer = 0;
    const startTime =
      performance.now() - progressRef.current * durationSeconds * 1000;

    const tick = () => {
      const nextProgress =
        (performance.now() - startTime) / (durationSeconds * 1000);

      if (nextProgress >= 1) {
        progressRef.current = 1;
        setProgress(1);
        setPlaying(false);
        return;
      }

      progressRef.current = nextProgress;
      setProgress(nextProgress);
      timer = window.setTimeout(tick, 16);
    };

    timer = window.setTimeout(tick, 16);

    return () => window.clearTimeout(timer);
  }, [durationSeconds, playing, playbackToken, routeLine]);

  return {
    playing,
    progress,
    restart,
    seekProgress,
    seekSeconds,
    togglePlay,
  };
}
