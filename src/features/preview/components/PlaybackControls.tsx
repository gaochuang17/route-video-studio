import { useRef } from 'react';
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
  onSeek: (seconds: number) => void;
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
  const trackRef = useRef<HTMLDivElement | null>(null);
  const scrubbingRef = useRef(false);

  const seekFromPointer = (
    event: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>,
  ) => {
    const track = trackRef.current;
    if (!track) {
      return;
    }

    const rect = track.getBoundingClientRect();
    onSeek(
      ((event.clientX - rect.left) / rect.width) * durationSeconds,
    );
  };

  const handlePointerDown = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    scrubbingRef.current = true;
    seekFromPointer(event);
  };

  const handlePointerMove = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (scrubbingRef.current) {
      seekFromPointer(event);
    }
  };

  const handlePointerUp = () => {
    scrubbingRef.current = false;
  };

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

      <div
        ref={trackRef}
        className={styles.progressTrack}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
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
