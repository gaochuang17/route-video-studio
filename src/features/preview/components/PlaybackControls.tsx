import type { MouseEvent as ReactMouseEvent } from 'react';
import {
  Download,
  LocateFixed,
  Pause,
  Play,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { IconButton } from '../../../ui/IconButton';
import styles from './PlaybackControls.module.css';

type PlaybackControlsProps = {
  routeReady: boolean;
  mapReady: boolean;
  playing: boolean;
  progress: number;
  durationSeconds: number;
  canZoomIn: boolean;
  canZoomOut: boolean;
  onTogglePlay: () => void;
  onRestart: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitOverview: () => void;
  onSeek: (event: ReactMouseEvent<HTMLDivElement>) => void;
  onOpenExport: (() => void) | undefined;
};

function formatTime(seconds: number) {
  const safeSeconds = Math.max(0, seconds);
  const whole = Math.floor(safeSeconds);
  const tenths = Math.floor((safeSeconds - whole) * 10);
  return `00:${whole.toString().padStart(2, '0')}.${tenths}`;
}

export function PlaybackControls({
  routeReady,
  mapReady,
  playing,
  progress,
  durationSeconds,
  canZoomIn,
  canZoomOut,
  onTogglePlay,
  onRestart,
  onZoomIn,
  onZoomOut,
  onFitOverview,
  onSeek,
  onOpenExport,
}: PlaybackControlsProps) {
  return (
    <div className={styles.controls}>
      <IconButton
        tone="instrument"
        onClick={onTogglePlay}
        disabled={!routeReady}
        title={playing ? '暂停' : '播放'}
      >
        {playing ? <Pause size={16} /> : <Play size={16} />}
      </IconButton>

      <IconButton tone="instrument" onClick={onRestart} disabled={!routeReady} title="重新播放">
        <RotateCcw size={16} />
      </IconButton>

      <div className={styles.zoomGroup}>
        <IconButton
          tone="instrument"
          onClick={onZoomOut}
          disabled={!mapReady || !canZoomOut}
          title="缩小地图"
          aria-label="缩小地图"
        >
          <ZoomOut size={16} />
        </IconButton>
        <IconButton
          tone="instrument"
          onClick={onZoomIn}
          disabled={!mapReady || !canZoomIn}
          title="放大地图"
          aria-label="放大地图"
        >
          <ZoomIn size={16} />
        </IconButton>
        <IconButton
          tone="instrument"
          onClick={onFitOverview}
          disabled={!mapReady || !routeReady}
          title="回到路线全景"
          aria-label="回到路线全景"
        >
          <LocateFixed size={16} />
        </IconButton>
      </div>

      <div className={styles.progressTrack} onClick={onSeek}>
        <div
          className={styles.progressFill}
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      <span className={styles.timeLabel}>
        {formatTime(progress * durationSeconds)} / {formatTime(durationSeconds)}
      </span>

      {onOpenExport ? (
        <button
          type="button"
          className={styles.exportTrigger}
          onClick={onOpenExport}
          disabled={!routeReady}
          title="导出视频"
        >
          <Download size={16} />
          导出
        </button>
      ) : null}
    </div>
  );
}
