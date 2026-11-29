import { TimelineStrip } from './TimelineStrip';
import type { TimelineSelection } from './timelineSelection';
import type {
  CameraZoomKeyframe,
  ItineraryTimeline,
  TimelineTimingMode,
} from '../../../lib/timeline';
import type { Place } from '../../../types';
import styles from './TimelineConsole.module.css';

type TimelineConsoleProps = {
  places: Place[];
  timeline: ItineraryTimeline | null;
  elapsedSeconds: number;
  durationSeconds: number;
  routeReady: boolean;
  cameraZoomKeyframes: CameraZoomKeyframe[];
  selection: TimelineSelection | null;
  timingMode: TimelineTimingMode;
  onSeek: (seconds: number) => void;
  onAddKeyframe: () => void;
  onKeyframesChange: (keyframes: CameraZoomKeyframe[]) => void;
  onSelectionChange: (selection: TimelineSelection | null) => void;
  onTimelineTimingChange: (patch: {
    timingMode?: TimelineTimingMode;
    legDurationOverrides?: Record<string, number>;
  }) => void;
};

export function TimelineConsole({
  places,
  timeline,
  elapsedSeconds,
  durationSeconds,
  routeReady,
  cameraZoomKeyframes,
  selection,
  timingMode,
  onSeek,
  onAddKeyframe,
  onKeyframesChange,
  onSelectionChange,
  onTimelineTimingChange,
}: TimelineConsoleProps) {
  return (
    <section className={styles.console} aria-label="时间轴控制台">
      <TimelineStrip
        places={places}
        timeline={timeline}
        durationSeconds={durationSeconds}
        routeReady={routeReady}
        elapsedSeconds={elapsedSeconds}
        cameraZoomKeyframes={cameraZoomKeyframes}
        selection={selection}
        onCameraZoomKeyframesChange={onKeyframesChange}
        onSelectionChange={onSelectionChange}
        timingMode={timingMode}
        onTimelineTimingChange={onTimelineTimingChange}
        onAddKeyframe={onAddKeyframe}
        onSeek={onSeek}
      />
    </section>
  );
}
