import { useCallback, useEffect, useMemo } from 'react';
import type { RefObject } from 'react';
import type maplibregl from 'maplibre-gl';
import type { AspectRatioOption } from '../../../lib/outputFormats';
import { createOverviewBounds, type NearbyCity } from '../../../lib/nearbyCities';
import { resolveViewModeRendering } from '../../../lib/mapStyle';
import {
  CINEMATIC_ENDPOINT_HOLD_SECONDS,
  CINEMATIC_REVEAL_SECONDS,
} from '../../../lib/camera/cinematicTiming';
import type { CameraMode, RouteLine, ViewMode } from '../../../types';

type UseOverviewCameraOptions = {
  mapRef: RefObject<maplibregl.Map | null>;
  cameraControlRef: { current: boolean };
  basemapMaxZoomRef: RefObject<number>;
  mapReady: boolean;
  previewWidth: number;
  previewHeight: number;
  aspectProfile: AspectRatioOption;
  routeLine: RouteLine | null;
  overviewCities: NearbyCity[];
  cameraMode: CameraMode;
  progress: number;
  viewMode: ViewMode;
};

export function useOverviewCamera({
  mapRef,
  cameraControlRef,
  basemapMaxZoomRef,
  mapReady,
  previewWidth,
  previewHeight,
  aspectProfile,
  routeLine,
  overviewCities,
  cameraMode,
  progress,
  viewMode,
}: UseOverviewCameraOptions) {
  const overviewPadding = useMemo(
    () => ({
      top: previewHeight * aspectProfile.safePadding.top,
      right: previewWidth * aspectProfile.safePadding.right,
      bottom: previewHeight * aspectProfile.safePadding.bottom,
      left: previewWidth * aspectProfile.safePadding.left,
    }),
    [aspectProfile, previewHeight, previewWidth],
  );

  const fitMapOverview = useCallback(
    (duration = 220) => {
      const map = mapRef.current;

      // 点击全景按钮后镜头重新回到自动控制；路线变化时的首次取景也使用同一入口。
      cameraControlRef.current = true;

      if (!map || !routeLine) {
        return;
      }

      const rendering = resolveViewModeRendering(viewMode);
      map.fitBounds(createOverviewBounds(routeLine, overviewCities), {
        padding: overviewPadding,
        duration,
        linear: duration === 0,
        // 一次缓动同时处理中心、缩放和 pitch，避免后一个 easeTo 取消取景。
        pitch: rendering.pitch,
      });
    },
    [
      cameraControlRef,
      mapRef,
      overviewCities,
      overviewPadding,
      routeLine,
      viewMode,
    ],
  );

  useEffect(() => {
    const map = mapRef.current;

    if (!mapReady || !map || !routeLine || previewWidth === 0) {
      return;
    }

    // 新路线先解除旧路线的最小缩放限制，确保较大行程也能完整计算视野。
    map.setMinZoom(2);
    map.setMaxZoom(basemapMaxZoomRef.current);

    // 参考城市参与初始视野，避免地图只贴合行程路线导致辅助坐标不可见。
    fitMapOverview(0);

    // 手动缩放不做路线级限制；如果路线移出画面，可用“回到路线全景”恢复。
    map.setMinZoom(2);
    map.setMaxZoom(basemapMaxZoomRef.current);
  }, [
    basemapMaxZoomRef,
    fitMapOverview,
    mapReady,
    mapRef,
    overviewCities,
    previewHeight,
    previewWidth,
    routeLine,
  ]);

  // 电影模式完成行驶后延迟片刻，再把镜头缓慢拉回路线全貌。
  useEffect(() => {
    const map = mapRef.current;

    if (!map || cameraMode !== 'cinematic' || progress < 1) {
      return;
    }

    const revealTimer = window.setTimeout(() => {
      if (cameraControlRef.current) {
        fitMapOverview(CINEMATIC_REVEAL_SECONDS * 1000);
      }
    }, CINEMATIC_ENDPOINT_HOLD_SECONDS * 1000);

    return () => window.clearTimeout(revealTimer);
  }, [cameraControlRef, cameraMode, fitMapOverview, mapRef, progress]);

  const zoomMap = useCallback(
    (direction: 1 | -1) => {
      const map = mapRef.current;

      if (!map || !mapReady) {
        return;
      }

      // 按钮缩放视为手动取景，暂停位置跟随。
      cameraControlRef.current = false;

      const currentZoom = map.getZoom();
      const targetZoom = direction === 1 ? map.getMaxZoom() : map.getMinZoom();
      // 接近边界时直接返回，配合按钮禁用态避免出现“点击无反馈”。
      if (Math.abs(currentZoom - targetZoom) < 0.001) {
        return;
      }

      // 缩放后地图触发 move；路线、站点和参考城市都会重新投影。
      if (direction === 1) {
        map.zoomIn({ duration: 180 });
      } else {
        map.zoomOut({ duration: 180 });
      }
    },
    [cameraControlRef, mapReady, mapRef],
  );

  const activeMap = mapReady ? mapRef.current : null;
  const currentZoom = activeMap?.getZoom() ?? 0;
  const canZoomIn =
    Boolean(activeMap) &&
    currentZoom < (activeMap?.getMaxZoom() ?? 0) - 0.001;
  const canZoomOut =
    Boolean(activeMap) &&
    currentZoom > (activeMap?.getMinZoom() ?? 0) + 0.001;

  return {
    canZoomIn,
    canZoomOut,
    fitMapOverview,
    overviewPadding,
    zoomMap,
  };
}
