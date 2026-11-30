import { useEffect, useState } from 'react';
import type { RefObject } from 'react';
import type maplibregl from 'maplibre-gl';
import type { Feature, Point } from 'geojson';
import {
  LABEL_ANCHOR_GAP,
  LABEL_TAIL_LENGTH,
  chooseRouteAwareLabelPlacement,
  createScreenBox,
  type ScreenBox,
} from '../lib/labelLayout';
import type {
  LabelAppearance,
  LabelPlacement,
  Place,
  ResolvedRouteAppearance,
  RouteLine,
  ViewMode,
} from '../../../types';
import { projectToScreen } from '../../../lib/geo/screenProjection';

type StopRoutePosition = {
  place: Place;
  alongKm: number;
  routePoint: Feature<Point>;
};

type UseAutoLabelLayoutOptions = {
  mapRef: RefObject<maplibregl.Map | null>;
  mapReady: boolean;
  routeLine: RouteLine | null;
  stopRoutePositions: StopRoutePosition[];
  previewWidth: number;
  previewHeight: number;
  routeTheme: ResolvedRouteAppearance;
  routeScaleFactor: number;
  labelAppearance: Partial<LabelAppearance>;
  showNearbyCities: boolean;
  viewMode: ViewMode;
};

export function useAutoLabelLayout({
  mapRef,
  mapReady,
  routeLine,
  stopRoutePositions,
  previewWidth,
  previewHeight,
  routeTheme,
  routeScaleFactor,
  labelAppearance,
  showNearbyCities,
  viewMode,
}: UseAutoLabelLayoutOptions) {
  const [autoLabelPlacements, setAutoLabelPlacements] = useState<
    Record<string, LabelPlacement>
  >({});

  /**
   * 自动方向只在路线、画幅或视角变化时重算一次；地图跟随移动不参与依赖。
   * 这样镜头逐帧移动时，标签相对标记的连接方向和间距不会被反复翻转。
   */
  useEffect(() => {
    const map = mapRef.current;

    if (
      !map ||
      !mapReady ||
      !routeLine ||
      !stopRoutePositions.length ||
      previewWidth === 0 ||
      previewHeight === 0
    ) {
      return;
    }

    let animationFrame = 0;
    const layoutTimer = window.setTimeout(() => {
      animationFrame = window.requestAnimationFrame(() => {
        const routePoints = (
          routeLine.geometry.coordinates as Array<[number, number]>
        ).map((coordinates) => projectToScreen(map, coordinates))
          .filter((point) => point.inFront && Number.isFinite(point.x) &&
            Number.isFinite(point.y));

        if (routePoints.length < 2) {
          return;
        }

        const gap = LABEL_ANCHOR_GAP * routeScaleFactor;
        const tailLength = LABEL_TAIL_LENGTH * routeScaleFactor;
        // 标签避让按路线整体最外层厚度计算，宽光晕和粗描边不会压住文字。
        const routeRenderWidth = Math.max(
          routeTheme.planned.enabled ? routeTheme.planned.width : 0,
          routeTheme.traveled.enabled ? routeTheme.traveled.width : 0,
          routeTheme.effects.glowEnabled && routeTheme.effects.glowWidth > 0
            ? routeTheme.effects.glowWidth
            : 0,
          routeTheme.effects.edgeEnabled && routeTheme.effects.edgeWidth > 0
            ? routeTheme.effects.edgeWidth
            : 0,
        );
        const clearanceTarget =
          (78 + routeRenderWidth / 2) * routeScaleFactor;
        const projectedStops = stopRoutePositions.map((stop, stopIndex) => {
          const screen = projectToScreen(
            map,
            stop.routePoint.geometry.coordinates as [number, number],
          );

          return { stop, stopIndex, screen };
        }).filter((item) =>
          item.screen.inFront &&
          Number.isFinite(item.screen.x) &&
          Number.isFinite(item.screen.y)
        );
        const stopBoxes = projectedStops.map(({ screen, stopIndex }) => {
          const radius = 13 * routeScaleFactor;

          return {
            index: stopIndex,
            box: {
              minX: screen.x - radius,
              maxX: screen.x + radius,
              minY: screen.y - radius,
              maxY: screen.y + radius,
            } satisfies ScreenBox,
          };
        });
        const labelNodes = Array.from(
          document.querySelectorAll<HTMLElement>(
            '.preview-stage [data-label-wrap] > [data-label-body]',
          ),
        );
        const occupiedLabels: ScreenBox[] = [];
        const nextPlacements: Record<string, LabelPlacement> = {};

        projectedStops.forEach(({ stop, stopIndex, screen: point }) => {
          const labelNode = labelNodes[stopIndex];
          const estimatedWidth =
            stop.place.name.length * 12 * routeScaleFactor +
            42 * routeScaleFactor;
          const labelWidth = labelNode?.offsetWidth || estimatedWidth;
          const labelHeight = labelNode?.offsetHeight || 38 * routeScaleFactor;
          const placement =
            stop.place.labelPlacement ??
            chooseRouteAwareLabelPlacement({
              point,
              routePoints,
              width: previewWidth,
              height: previewHeight,
              labelWidth,
              labelHeight,
              gap,
              tailLength,
              clearanceTarget,
              occupiedLabels,
              stopBoxes,
              stopIndex,
            });

          nextPlacements[stop.place.id] = placement;
          occupiedLabels.push(
            createScreenBox(
              point,
              placement,
              labelWidth,
              labelHeight,
              gap,
              tailLength,
            ),
          );
        });

        setAutoLabelPlacements(nextPlacements);
      });
    }, 420);

    return () => {
      window.clearTimeout(layoutTimer);
      window.cancelAnimationFrame(animationFrame);
    };
  }, [
    labelAppearance,
    mapReady,
    previewHeight,
    previewWidth,
    routeLine,
    routeTheme,
    routeScaleFactor,
    showNearbyCities,
    stopRoutePositions,
    viewMode,
  ]);

  return {
    autoLabelPlacements,
  };
}
