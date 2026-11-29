import { MousePointerClick, X } from 'lucide-react';
import {
  type CameraZoomEasing,
  type CameraZoomKeyframe,
  type ItineraryTimeline,
  type TimelineSegment,
  type TimelineTimingMode,
} from '../../../lib/timeline';
import type { Place } from '../../../types';
import type { TimelineSelection } from './timelineSelection';
import { DurationInput } from './DurationInput';
import styles from './TimelineInspector.module.css';

type TimelineInspectorProps = {
  selection: TimelineSelection | null;
  timeline: ItineraryTimeline | null;
  places: Place[];
  cameraZoomKeyframes: CameraZoomKeyframe[];
  timingMode: TimelineTimingMode;
  legDurationOverrides: Record<string, number>;
  onKeyframesChange: (keyframes: CameraZoomKeyframe[]) => void;
  onTimelineTimingChange: (patch: {
    legDurationOverrides?: Record<string, number>;
  }) => void;
  onDwellChange: (placeId: string, seconds: number) => void;
  onClose: () => void;
};

const KIND_NAMES: Record<TimelineSegment['kind'], string> = {
  travel: '行驶段',
  dwell: '停留段',
};

const EASING_NAMES: Record<CameraZoomEasing, string> = {
  smooth: '平滑',
  linear: '线性',
  easeIn: '缓入',
  easeOut: '缓出',
  easeInOut: '缓入缓出',
  hold: '保持',
};

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

function formatSeconds(seconds: number) {
  return `${seconds.toFixed(1)}s`;
}

function getSegmentTitle(segment: TimelineSegment, places: Place[]) {
  if (segment.kind === 'dwell') {
    return places.find((place) => place.id === segment.placeId)?.name ??
      '地点停留';
  }

  if (segment.kind === 'travel') {
    const from = places.find((place) => place.id === segment.fromPlaceId)?.name ??
      '起点';
    const to = places.find((place) => place.id === segment.toPlaceId)?.name ??
      '终点';
    return `${from} → ${to}`;
  }

  return KIND_NAMES[segment.kind];
}

export function TimelineInspector({
  selection,
  timeline,
  places,
  cameraZoomKeyframes,
  timingMode,
  legDurationOverrides,
  onKeyframesChange,
  onTimelineTimingChange,
  onDwellChange,
  onClose,
}: TimelineInspectorProps) {
  if (!timeline || !selection) {
    return (
      <div className={styles.empty}>
        <MousePointerClick size={18} aria-hidden="true" />
        <p>选中时间轴上的分段或关键帧，在这里调整属性。</p>
      </div>
    );
  }

  const segment = selection.kind === 'segment'
    ? timeline.segments.find((item) => item.id === selection.id)
    : undefined;
  const keyframe = selection.kind === 'keyframe'
    ? cameraZoomKeyframes.find((item) => item.id === selection.id)
    : undefined;

  if (!segment && !keyframe) {
    return (
      <div className={styles.empty}>
        <MousePointerClick size={18} aria-hidden="true" />
        <p>选中时间轴上的分段或关键帧，在这里调整属性。</p>
      </div>
    );
  }

  const updateKeyframe = (id: string, patch: Partial<CameraZoomKeyframe>) => {
    onKeyframesChange(
      cameraZoomKeyframes.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    );
  };

  return (
    <>
      <aside className={styles.inspector} aria-label="时间轴属性">
        <header className={styles.header}>
          <div className={styles.titleGroup}>
            <span className={styles.eyebrow}>
              {segment ? '分段属性' : '镜头关键帧'}
            </span>
            <strong>
              {segment
                ? getSegmentTitle(segment, places)
                : formatSeconds(keyframe!.seconds)}
            </strong>
          </div>
          <button type="button" onClick={onClose} aria-label="关闭属性面板">
            <X size={15} />
          </button>
        </header>

        <div className={styles.body}>
          {segment ? (
            <>
              <div className={styles.readOnlyGrid}>
                <span>开始</span>
                <strong>{formatSeconds(segment.startSeconds)}</strong>
                <span>结束</span>
                <strong>{formatSeconds(segment.endSeconds)}</strong>
              </div>

              {segment.kind === 'travel' ? (
                <div className={styles.field}>
                  <label>时长</label>
                  <DurationInput
                    key={`travel-duration:${segment.id}`}
                    value={segment.durationSeconds}
                    minimum={0.1}
                    maximum={30}
                    disabled={timingMode === 'auto'}
                    onChange={(seconds) => onTimelineTimingChange({
                      legDurationOverrides: {
                        ...legDurationOverrides,
                        [segment.id]: seconds,
                      },
                    })}
                  />
                  <small>
                    {timingMode === 'auto'
                      ? '自动模式按路线距离分配。'
                      : '修改后立即重算总时长，总时长不会低于 8s。'}
                  </small>
                  {timingMode === 'manual' &&
                  legDurationOverrides[segment.id] !== undefined ? (
                    <button
                      type="button"
                      className={styles.textButton}
                      onClick={() => {
                        const nextOverrides = { ...legDurationOverrides };
                        delete nextOverrides[segment.id];
                        onTimelineTimingChange({
                          legDurationOverrides: nextOverrides,
                        });
                      }}
                    >
                      恢复默认时长
                    </button>
                  ) : null}
                </div>
              ) : null}

              {segment.kind === 'dwell' ? (() => {
                const place = places.find(
                  (item) => item.id === segment.placeId,
                );

                if (!place) {
                  return null;
                }

                return (
                  <div className={styles.field}>
                    <label>停留时长</label>
                    <DurationInput
                      key={`dwell-duration:${place.id}:${segment.id}`}
                      value={segment.durationSeconds}
                      minimum={0}
                      onChange={(seconds) => onDwellChange(place.id, seconds)}
                    />
                    {segment.requestedDurationSeconds !== undefined &&
                    Math.abs(
                      segment.requestedDurationSeconds -
                        segment.durationSeconds,
                    ) > 0.05 ? (
                      <small>
                        自动模式已压缩为 {formatSeconds(segment.durationSeconds)}。
                      </small>
                    ) : (
                      <small>修改后会在该地点保持当前位置。</small>
                    )}
                  </div>
                );
              })() : null}

            </>
          ) : null}

          {keyframe ? (
            <>
              <div className={styles.field}>
                <label>时间</label>
                <DurationInput
                    key={`keyframe-time:${keyframe.id}`}
                  value={keyframe.seconds}
                  minimum={0}
                  maximum={timeline.durationSeconds}
                  ariaLabel="关键帧时间"
                  onChange={(seconds) => updateKeyframe(keyframe.id, { seconds })}
                />
              </div>

              <div className={styles.field}>
                <label>Zoom</label>
                <div className={styles.rangeRow}>
                  <input
                    type="range"
                    min={2}
                    max={22}
                    step={0.1}
                    value={keyframe.zoom}
                    onChange={(event) => updateKeyframe(keyframe.id, {
                      zoom: Number(event.target.value),
                    })}
                  />
                  <input
                    type="number"
                    min={2}
                    max={22}
                    step={0.1}
                    value={Number(keyframe.zoom.toFixed(1))}
                    onChange={(event) => updateKeyframe(keyframe.id, {
                      zoom: clamp(
                        Number(event.target.value),
                        2,
                        22,
                      ),
                    })}
                  />
                </div>
              </div>

              <div className={styles.field}>
                <label>插值</label>
                <select
                  value={keyframe.easing}
                  onChange={(event) => updateKeyframe(keyframe.id, {
                    easing: event.target.value as CameraZoomEasing,
                  })}
                >
                  {(Object.keys(EASING_NAMES) as CameraZoomEasing[]).map(
                    (easing) => (
                      <option key={easing} value={easing}>
                        {EASING_NAMES[easing]}
                      </option>
                    ),
                  )}
                </select>
              </div>

              <details className={styles.advanced} open>
                <summary>高级镜头属性</summary>
                <div className={styles.advancedBody}>
                  <label className={styles.checkRow}>
                    <input
                      type="checkbox"
                      checked={keyframe.pitch !== undefined}
                      onChange={(event) => updateKeyframe(keyframe.id, {
                        pitch: event.target.checked ? 30 : undefined,
                      })}
                    />
                    Pitch
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={85}
                    step={1}
                    disabled={keyframe.pitch === undefined}
                    value={keyframe.pitch ?? 30}
                    onChange={(event) => updateKeyframe(keyframe.id, {
                      pitch: clamp(Number(event.target.value), 0, 85),
                    })}
                  />

                  <label className={styles.checkRow}>
                    <input
                      type="checkbox"
                      checked={keyframe.bearing !== undefined}
                      onChange={(event) => updateKeyframe(keyframe.id, {
                        bearing: event.target.checked ? 0 : undefined,
                      })}
                    />
                    方位角
                  </label>
                  <input
                    type="number"
                    min={-180}
                    max={180}
                    step={1}
                    disabled={keyframe.bearing === undefined}
                    value={keyframe.bearing ?? 0}
                    onChange={(event) => updateKeyframe(keyframe.id, {
                      bearing: clamp(Number(event.target.value), -180, 180),
                    })}
                  />

                  <label className={styles.checkRow}>
                    <input
                      type="checkbox"
                      checked={keyframe.center !== undefined}
                      onChange={(event) => updateKeyframe(keyframe.id, {
                        center: event.target.checked
                          ? { lng: 116.397, lat: 39.909 }
                          : undefined,
                      })}
                    />
                    中心点
                  </label>
                  <div className={styles.coordinateGrid}>
                    <input
                      type="number"
                      min={-180}
                      max={180}
                      step={0.0001}
                      disabled={keyframe.center === undefined}
                      value={keyframe.center?.lng ?? 116.397}
                      onChange={(event) => updateKeyframe(keyframe.id, {
                        center: {
                          lng: clamp(Number(event.target.value), -180, 180),
                          lat: keyframe.center?.lat ?? 39.909,
                        },
                      })}
                    />
                    <input
                      type="number"
                      min={-90}
                      max={90}
                      step={0.0001}
                      disabled={keyframe.center === undefined}
                      value={keyframe.center?.lat ?? 39.909}
                      onChange={(event) => updateKeyframe(keyframe.id, {
                        center: {
                          lng: keyframe.center?.lng ?? 116.397,
                          lat: clamp(Number(event.target.value), -90, 90),
                        },
                      })}
                    />
                  </div>
                </div>
              </details>

              <button
                type="button"
                className={styles.deleteButton}
                onClick={() => {
                  onKeyframesChange(
                    cameraZoomKeyframes.filter(
                      (item) => item.id !== keyframe.id,
                    ),
                  );
                  onClose();
                }}
              >
                删除关键帧
              </button>
            </>
          ) : null}
        </div>
      </aside>
      <button
        type="button"
        className={styles.backdrop}
        aria-label="关闭时间轴属性面板"
        onClick={onClose}
      />
    </>
  );
}
