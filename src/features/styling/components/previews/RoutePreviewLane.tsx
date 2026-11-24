import { useId } from 'react';
import {
  getRouteDashPattern,
  withRouteOpacity,
} from '../../../../lib/routeAppearance';
import type { ResolvedRouteAppearance } from '../../../../types';
import styles from './RoutePreviewLane.module.css';

type RoutePreviewLaneProps = {
  theme: ResolvedRouteAppearance;
  className?: string;
  showStartMarker?: boolean;
  variant?: 'boxed' | 'bare';
};

const TRAVELED_PATH = 'M10 34 C56 32 94 29 140 24';
const PLANNED_PATH = 'M140 24 C186 19 226 16 270 12';
const START_POINT = { x: 10, y: 34 };

/** 路线带前半段预览已行驶样式，后半段预览计划路线样式。 */
export function RoutePreviewLane({
  theme,
  className,
  showStartMarker = false,
  variant = 'boxed',
}: RoutePreviewLaneProps) {
  const rawGradientId = useId();
  const gradientId = `route-preview-${rawGradientId.replace(/[^a-z0-9]/gi, '')}`;
  const plannedDash = getRouteDashPattern(theme.planned);
  const traveledDash = getRouteDashPattern(theme.traveled);

  return (
    <div
      className={[
        styles.lane,
        variant === 'bare' ? styles.bare : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      aria-hidden="true"
    >
      <svg viewBox="0 0 280 48" preserveAspectRatio="none">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0%" stopColor={theme.traveled.tailColor} />
            <stop offset="100%" stopColor={theme.traveled.color} />
          </linearGradient>
        </defs>

        {theme.planned.enabled ? (
          <path
            d={PLANNED_PATH}
            fill="none"
            stroke={withRouteOpacity(theme.planned.color, theme.planned.opacity)}
            strokeLinecap={theme.planned.roundCap ? 'round' : 'butt'}
            strokeLinejoin="round"
            strokeWidth={theme.planned.width * 0.42}
            strokeDasharray={
              plannedDash.length ? plannedDash.join(' ') : undefined
            }
          />
        ) : null}

        {theme.traveled.enabled ? (
          <>
            {theme.effects.glowEnabled ? (
              <path
                d={TRAVELED_PATH}
                fill="none"
                stroke={withRouteOpacity(
                  theme.effects.glowColor,
                  theme.effects.glowOpacity,
                )}
                strokeLinecap="round"
                strokeWidth={theme.effects.glowWidth * 0.42}
                style={{
                  filter: theme.effects.glowBlur
                    ? `blur(${theme.effects.glowBlur * 0.3}px)`
                    : undefined,
                }}
              />
            ) : null}
            {theme.effects.edgeEnabled ? (
              <path
                d={TRAVELED_PATH}
                fill="none"
                stroke={withRouteOpacity(
                  theme.effects.edgeColor,
                  theme.effects.edgeOpacity,
                )}
                strokeLinecap={theme.traveled.roundCap ? 'round' : 'butt'}
                strokeLinejoin="round"
                strokeWidth={theme.effects.edgeWidth * 0.46}
                strokeDasharray={
                  traveledDash.length ? traveledDash.join(' ') : undefined
                }
              />
            ) : null}
            <path
              d={TRAVELED_PATH}
              fill="none"
              stroke={
                theme.traveled.colorMode === 'solid'
                  ? theme.traveled.color
                  : `url(#${gradientId})`
              }
              strokeLinecap={theme.traveled.roundCap ? 'round' : 'butt'}
              strokeLinejoin="round"
              strokeWidth={
                theme.traveled.colorMode === 'comet'
                  ? theme.traveled.width * 0.46
                  : theme.traveled.width * 0.42
              }
              opacity={
                theme.traveled.colorMode === 'comet'
                  ? theme.traveled.opacity * 0.82
                  : theme.traveled.opacity
              }
              strokeDasharray={
                traveledDash.length ? traveledDash.join(' ') : undefined
              }
            />
          </>
        ) : null}

        {showStartMarker ? (
          <circle
            cx={START_POINT.x}
            cy={START_POINT.y}
            r="4.5"
            fill="var(--chalk)"
            stroke="rgba(20, 28, 24, 0.88)"
            strokeWidth="2"
          />
        ) : null}
      </svg>
    </div>
  );
}
