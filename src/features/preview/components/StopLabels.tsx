import {
  easeOutCubic,
  interpolateClamped,
} from '../../../lib/animation';
import {
  LABEL_ANCHOR_GAP,
  LABEL_APPROACH_PROGRESS,
  LABEL_SETTLE_PROGRESS,
} from '../lib/labelLayout';
import { DEFAULT_LABEL_STYLE, StopLabelBody } from '../../../graphics/StopLabel';
import type { ProjectedStopMarker } from '../hooks/usePreviewProjection';
import type { LabelAppearance } from '../../../types';
import labelStyles from './StopLabels.module.css';

type StopLabelsProps = {
  stopMarkers: ProjectedStopMarker[];
  elapsedSeconds: number;
  travelProgress: number;
  labelAppearance: Partial<LabelAppearance>;
  scaleFactor: number;
};

export function StopLabels({
  stopMarkers,
  elapsedSeconds,
  travelProgress,
  labelAppearance,
  scaleFactor,
}: StopLabelsProps) {
  return (
    <>
      {stopMarkers.map((marker, index) => {
        // 标签开场淡入；接近和到达后共用一个更慢的呼吸式放大窗口。
        const labelOpacity = interpolateClamped(
          elapsedSeconds,
          [0.05, 0.2667],
          [0, 1],
        );
        const labelScale =
          marker.progressRatio <= 0.001
            ? 1.1
            : interpolateClamped(
                travelProgress,
                [
                  Math.max(0, marker.progressRatio - LABEL_APPROACH_PROGRESS),
                  Math.min(1, marker.progressRatio + LABEL_SETTLE_PROGRESS),
                ],
                [0.84, 1.1],
                { easing: easeOutCubic },
              );
        const placement = marker.labelPlacement;
        const gap = LABEL_ANCHOR_GAP * scaleFactor;
        const anchorX =
          placement === 'left' ? '-100%' : placement === 'right' ? '0%' : '-50%';
        const anchorY =
          placement === 'bottom' ? '0%' : placement === 'top' ? '-100%' : '-50%';
        const marginLeft = placement === 'left' ? -gap : placement === 'right' ? gap : 0;
        const marginTop = placement === 'bottom' ? gap : placement === 'top' ? -gap : 0;
        const transformOrigin =
          placement === 'left'
            ? 'right center'
            : placement === 'right'
              ? 'left center'
              : placement === 'top'
                ? 'center bottom'
                : 'center top';

        return (
          <div
            key={`stop-label-${marker.id}-${index}`}
            className={labelStyles.wrap}
            data-label-wrap=""
            data-label-placement={placement}
            style={{
              left: marker.x,
              top: marker.y,
              transform: `translate(${anchorX}, ${anchorY})`,
              marginLeft,
              marginTop,
              opacity: labelOpacity,
            }}
          >
            <StopLabelBody
              style={DEFAULT_LABEL_STYLE}
              appearance={labelAppearance}
              name={marker.name}
              number={index + 1}
              placement={placement}
              scaleFactor={scaleFactor}
              approachScale={labelScale}
              transformOrigin={transformOrigin}
            />
          </div>
        );
      })}
    </>
  );
}
