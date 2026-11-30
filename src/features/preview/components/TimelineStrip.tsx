import { useMemo, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { Plus, SlidersHorizontal, Sparkles } from 'lucide-react';
import {
  sortCameraZoomKeyframes,
  type CameraZoomKeyframe,
  type ItineraryTimeline,
  type TimelineSegment,
  type TimelineTimingMode,
} from '../../../lib/timeline';
import type { Place } from '../../../types';
import type { TimelineSelection } from './timelineSelection';
import styles from './TimelineStrip.module.css';

type TimelineStripProps = {
  places: Place[];
  timeline: ItineraryTimeline | null;
  durationSeconds: number;
  routeReady: boolean;
  elapsedSeconds: number;
  cameraZoomKeyframes: CameraZoomKeyframe[];
  selection: TimelineSelection | null;
  onCameraZoomKeyframesChange: (keyframes: CameraZoomKeyframe[]) => void;
  onSelectionChange: (selection: TimelineSelection | null) => void;
  timingMode: TimelineTimingMode;
  onTimelineTimingChange: (patch: {
    timingMode?: TimelineTimingMode;
    legDurationOverrides?: Record<string, number>;
  }) => void;
  onAddKeyframe: () => void;
  onSeek: (seconds: number) => void;
};

const KIND_NAMES: Record<TimelineSegment['kind'], string> = {
  travel: '行驶',
  dwell: '停留',
};

const RULER_STEPS = [0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300];

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

function getSegmentTitle(
  segment: TimelineSegment,
  placeNames: Map<string, string>,
) {
  if (segment.kind === 'dwell') {
    return placeNames.get(segment.placeId ?? '') ?? '地点停留';
  }

  if (segment.kind === 'travel') {
    const from = placeNames.get(segment.fromPlaceId ?? '') ?? '起点';
    const to = placeNames.get(segment.toPlaceId ?? '') ?? '终点';
    return `${from} → ${to}`;
  }

  return KIND_NAMES[segment.kind];
}

export function TimelineStrip({
  places,
  timeline,
  durationSeconds,
  routeReady,
  elapsedSeconds,
  cameraZoomKeyframes,
  selection,
  onCameraZoomKeyframesChange,
  onSelectionChange,
  timingMode,
  onTimelineTimingChange,
  onAddKeyframe,
  onSeek,
}: TimelineStripProps) {
  const keyframeTrackRef = useRef<HTMLDivElement | null>(null);
  const tracksRef = useRef<HTMLDivElement | null>(null);
  const draggingKeyframeId = useRef<string | null>(null);
  const scrubbingRef = useRef(false);
  const keyframes = useMemo(
    () => sortCameraZoomKeyframes(cameraZoomKeyframes),
    [cameraZoomKeyframes],
  );
  const placeNames = useMemo(
    () => new Map(places.map((place) => [place.id, place.name])),
    [places],
  );
  const ruler = useMemo(() => {
    const duration = timeline?.durationSeconds ?? durationSeconds;

    if (!Number.isFinite(duration) || duration <= 0) {
    return {
      major: [] as number[],
      minor: [] as number[],
      decimals: 1,
    };
    }

    let step = RULER_STEPS[RULER_STEPS.length - 1];

    for (const candidate of RULER_STEPS) {
      if (duration / candidate <= 16) {
        step = candidate;
        break;
      }
    }

    const decimals = step < 1 ? 1 : 0;
    const major: number[] = [];
    const minor: number[] = [];
    const majorCount = Math.floor(duration / step + 1e-6);

    for (let index = 0; index <= majorCount; index += 1) {
      major.push(Number((index * step).toFixed(decimals)));

      for (let subdivision = 1; subdivision < 4; subdivision += 1) {
        const minorTime = (index + subdivision / 4) * step;

        if (minorTime < duration) {
          minor.push(Number(minorTime.toFixed(Math.max(decimals, 2))));
        }
      }
    }

    return { major, minor, decimals };
  }, [timeline, durationSeconds]);

  const duration = timeline?.durationSeconds ?? durationSeconds;
  const segments = timeline?.segments ?? [];

  const getTimeFromPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const track = tracksRef.current;
    if (!track) {
      return 0;
    }

    const rect = track.getBoundingClientRect();
    return clamp(
      ((event.clientX - rect.left) / rect.width) * duration,
      0,
      duration,
    );
  };

  const moveKeyframe = (event: ReactPointerEvent<HTMLDivElement>) => {
    const id = draggingKeyframeId.current;
    if (!id) {
      return;
    }

    onCameraZoomKeyframesChange(
      cameraZoomKeyframes.map((keyframe) =>
        keyframe.id === id
          ? {
            ...keyframe,
            seconds: Number(getTimeFromPointer(event).toFixed(1)),
          }
          : keyframe,
      ),
    );
  };

  const seekFromPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    onSeek(getTimeFromPointer(event));
  };

  const handleSurfacePointerDown = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const segmentId = event.target instanceof Element
      ? event.target.closest(`button[data-segment-id]`)
        ?.getAttribute('data-segment-id')
      : null;

    if (segmentId) {
      onSelectionChange({ kind: 'segment', id: segmentId });
    }

    event.currentTarget.setPointerCapture(event.pointerId);
    scrubbingRef.current = true;
    seekFromPointer(event);
  };

  const handleSurfacePointerMove = (
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (scrubbingRef.current) {
      seekFromPointer(event);
    }
  };

  const handleSurfacePointerUp = () => {
    scrubbingRef.current = false;
  };

  return (
    <section className={styles.strip} aria-label="行程时间轴">
      <div className={styles.header}>
        <div className={styles.modeSwitch} role="radiogroup" aria-label="时长模式">
          <button
            type="button"
            role="radio"
            aria-checked={timingMode === 'auto'}
            className={timingMode === 'auto'
              ? `${styles.modeButton} ${styles.modeActive}`
              : styles.modeButton}
            onClick={() => onTimelineTimingChange({ timingMode: 'auto' })}
          >
            <Sparkles size={12} aria-hidden="true" />
            自动
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={timingMode === 'manual'}
            className={timingMode === 'manual'
              ? `${styles.modeButton} ${styles.modeActive}`
              : styles.modeButton}
            onClick={() => onTimelineTimingChange({ timingMode: 'manual' })}
          >
            <SlidersHorizontal size={12} aria-hidden="true" />
            手动
          </button>
        </div>

        <div className={styles.readout} role="status" aria-live="off">
          <strong>{elapsedSeconds.toFixed(1)}s</strong>
          <span>/</span>
          <span>{duration.toFixed(1)}s</span>
        </div>

        <strong className={styles.total}>
          总时长 {duration.toFixed(1)}s
        </strong>

        <button
          type="button"
          className={styles.addButton}
          disabled={!routeReady}
          onClick={onAddKeyframe}
          title={routeReady ? '在播放头添加镜头关键帧' : '生成路线后可添加镜头关键帧'}
        >
          <Plus size={13} />
          关键帧
        </button>
      </div>

      <div
        ref={tracksRef}
        className={styles.tracks}
        onPointerDown={handleSurfacePointerDown}
        onPointerMove={handleSurfacePointerMove}
        onPointerUp={handleSurfacePointerUp}
        onPointerLeave={handleSurfacePointerUp}
      >
        <div className={styles.ruler} aria-hidden="true">
          {ruler.minor.map((time) => (
            <span
              key={`minor-${time}`}
              className={styles.minorTick}
              style={{ left: `${(time / duration) * 100}%` }}
            />
          ))}
          {ruler.major.map((time) => {
            const ratio = time / duration;

            return (
              <span
                key={`major-${time}`}
                className={ratio === 0
                  ? `${styles.tickLabel} ${styles.tickFirst}`
                  : ratio > 0.94
                    ? `${styles.tickLabel} ${styles.tickLast}`
                    : styles.tickLabel}
                style={{ left: `${ratio * 100}%` }}
              >
                {time.toFixed(ruler.decimals)}s
              </span>
            );
          })}
        </div>

        <div className={styles.segmentTrack} role="group">
          {segments.length > 0 ? segments.map((segment) => {
            const ratio = duration > 0
              ? segment.durationSeconds / duration
              : 0;
            const selected = selection?.kind === 'segment' &&
              selection.id === segment.id;

            return (
              <button
                key={segment.id}
                type="button"
                data-segment-id={segment.id}
                className={`${styles.segment} ${styles[segment.kind]}${
                  selected ? ` ${styles.selected}` : ''
                }`}
                style={{ flexGrow: Math.max(0.02, segment.durationSeconds) }}
                onClick={() => onSelectionChange({ kind: 'segment', id: segment.id })}
                aria-label={`${getSegmentTitle(segment, placeNames)}，${segment.durationSeconds.toFixed(1)}秒`}
                title={`${getSegmentTitle(segment, placeNames)} · ${segment.durationSeconds.toFixed(1)}s`}
              >
                {segment.kind === 'dwell' || ratio > 0.14 ? (
                  <span className={styles.segmentContent}>
                    <span className={styles.segmentLabel}>
                      {getSegmentTitle(segment, placeNames)}
                    </span>
                    <span className={styles.segmentDuration}>
                      {segment.durationSeconds.toFixed(1)}s
                    </span>
                  </span>
                ) : (
                  <span className={styles.segmentDuration}>
                    {segment.durationSeconds.toFixed(1)}s
                  </span>
                )}
              </button>
            );
          }) : (
            <div
              className={`${styles.segment} ${styles.ghost}`}
              style={{ flexGrow: 1 }}
            >
              <span className={styles.segmentLabel}>
                行程待生成 · 添加地点后自动排布
              </span>
            </div>
          )}
        </div>

          <div
            ref={keyframeTrackRef}
            className={styles.keyframeTrack}
            onPointerMove={moveKeyframe}
            onPointerUp={() => {
              draggingKeyframeId.current = null;
            }}
            onPointerLeave={() => {
              draggingKeyframeId.current = null;
            }}
          >
            {keyframes.map((keyframe) => {
              const selected = selection?.kind === 'keyframe' &&
                selection.id === keyframe.id;

              return (
                <button
                  key={keyframe.id}
                  type="button"
                  className={`${styles.keyframe}${
                    selected ? ` ${styles.keyframeSelected}` : ''
                  }`}
                  style={{
                    left: `${(keyframe.seconds / duration) * 100}%`,
                  }}
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelectionChange({ kind: 'keyframe', id: keyframe.id });
                  }}
                  onPointerDown={(event) => {
                    event.stopPropagation();
                    event.currentTarget.setPointerCapture(event.pointerId);
                    draggingKeyframeId.current = keyframe.id;
                    onSeek(keyframe.seconds);
                    onSelectionChange({ kind: 'keyframe', id: keyframe.id });
                  }}
                  onDoubleClick={(event) => event.stopPropagation()}
                  aria-label={`镜头关键帧，${keyframe.seconds.toFixed(1)}秒，zoom ${keyframe.zoom.toFixed(1)}`}
                  title={`${keyframe.seconds.toFixed(1)}s · zoom ${keyframe.zoom.toFixed(1)}`}
                />
              );
            })}
          </div>

        <div
          className={styles.playhead}
          style={{
            left: `${(elapsedSeconds / duration) * 100}%`,
          }}
        />
      </div>
    </section>
  );
}
