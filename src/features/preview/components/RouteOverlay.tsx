import type { ProjectedVehicle } from '../hooks/usePreviewProjection';
import type { ResolvedRouteAppearance, VehicleIcon } from '../../../types';
import {
  getRouteVehicleGlowColor,
  interpolateRouteColor,
  withRouteOpacity,
} from '../../../lib/routeAppearance';
import { VehicleMarkerShape } from '../../../graphics/VehicleMarker';
import overlayStyles from './RouteOverlay.module.css';

type RouteOverlayProps = {
  previewWidth: number;
  previewHeight: number;
  routeTheme: ResolvedRouteAppearance;
  routeScaleFactor: number;
  plannedPath: string;
  plannedDashedPath: string;
  traveledPath: string;
  traveledDashedPath: string;
  traveledSegmentPaths: string[];
  vehicle: ProjectedVehicle;
  vehicleIcon: VehicleIcon;
};

export function RouteOverlay({
  previewWidth,
  previewHeight,
  routeTheme,
  routeScaleFactor,
  plannedPath,
  plannedDashedPath,
  traveledPath,
  traveledDashedPath,
  traveledSegmentPaths,
  vehicle,
  vehicleIcon,
}: RouteOverlayProps) {
  return (
    <svg
      className={overlayStyles.overlay}
      viewBox={`0 0 ${Math.max(1, previewWidth)} ${Math.max(1, previewHeight)}`}
      preserveAspectRatio="none"
    >
      {routeTheme.planned.enabled && (plannedPath || plannedDashedPath) ? (
        <path
          d={plannedDashedPath || plannedPath}
          fill="none"
          stroke={withRouteOpacity(
            routeTheme.planned.color,
            routeTheme.planned.opacity,
          )}
          strokeLinecap={routeTheme.planned.roundCap ? 'round' : 'butt'}
          strokeLinejoin="round"
          strokeWidth={routeTheme.planned.width * routeScaleFactor}
          // 离散虚线段已经自带间隙；这里不能再叠加 path 级 dasharray。
          strokeDasharray={undefined}
          strokeDashoffset={0}
          opacity={1}
        />
      ) : null}

      {routeTheme.traveled.enabled && traveledPath ? (
        <>
          {routeTheme.effects.glowEnabled && routeTheme.effects.glowWidth > 0 ? (
            <path
              d={traveledPath}
              fill="none"
              stroke={withRouteOpacity(
                routeTheme.effects.glowColor,
                routeTheme.effects.glowOpacity,
              )}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={routeTheme.effects.glowWidth * routeScaleFactor}
              style={
                routeTheme.effects.glowBlur
                  ? {
                      filter: `blur(${routeTheme.effects.glowBlur * routeScaleFactor}px)`,
                    }
                  : undefined
              }
            />
          ) : null}
          {routeTheme.effects.edgeEnabled && routeTheme.effects.edgeWidth > 0 ? (
            <path
              d={routeTheme.traveled.lineStyle === 'solid'
                ? traveledPath
                : traveledDashedPath}
              fill="none"
              stroke={withRouteOpacity(
                routeTheme.effects.edgeColor,
                routeTheme.effects.edgeOpacity,
              )}
              strokeLinecap={routeTheme.traveled.roundCap ? 'round' : 'butt'}
              strokeLinejoin="round"
              strokeWidth={routeTheme.effects.edgeWidth * routeScaleFactor}
            />
          ) : null}
          {routeTheme.traveled.colorMode === 'solid'
            ? (
              <path
                d={routeTheme.traveled.lineStyle === 'solid'
                  ? traveledPath
                  : traveledDashedPath}
                fill="none"
                stroke={withRouteOpacity(
                  routeTheme.traveled.color,
                  routeTheme.traveled.opacity,
                )}
                strokeLinecap={routeTheme.traveled.roundCap ? 'round' : 'butt'}
                strokeLinejoin="round"
                strokeWidth={routeTheme.traveled.width * routeScaleFactor}
              />
            )
            : traveledSegmentPaths.map((segmentPath, index) => {
              const ratio = index / Math.max(1, traveledSegmentPaths.length - 1);
              const cometProgress = 0.08 + ratio * 0.92;

              return (
                <path
                  key={`traveled-segment-${index}`}
                  d={segmentPath}
                  fill="none"
                  stroke={interpolateRouteColor(
                    routeTheme.traveled.tailColor,
                    routeTheme.traveled.color,
                    ratio,
                  )}
                  strokeLinecap={routeTheme.traveled.roundCap ? 'round' : 'butt'}
                  strokeLinejoin="round"
                  strokeWidth={
                    (routeTheme.traveled.colorMode === 'comet'
                      ? routeTheme.traveled.width * (0.42 + cometProgress * 0.58)
                      : routeTheme.traveled.width) * routeScaleFactor
                  }
                  opacity={
                    routeTheme.traveled.colorMode === 'comet'
                      ? cometProgress * routeTheme.traveled.opacity
                      : routeTheme.traveled.opacity
                  }
                />
              );
            })}
        </>
      ) : null}

      {vehicle && vehicleIcon !== 'none' ? (
        <g
          transform={`translate(${vehicle.x} ${vehicle.y}) rotate(${vehicle.bearing})`}
        >
          <VehicleMarkerShape
            icon={vehicleIcon}
            scaleFactor={routeScaleFactor}
            glowColor={getRouteVehicleGlowColor(routeTheme)}
          />
        </g>
      ) : null}
    </svg>
  );
}
