import { useEffect, useMemo } from 'react';
import type { RefObject } from 'react';
import type maplibregl from 'maplibre-gl';
import type { Feature, Point } from 'geojson';
import {
  FOLLOW_CAMERA_BEARING,
  buildSmoothedElevationProfile,
  createFollowCameraPath,
  sampleFollowCameraCenter,
  sampleSmoothedElevation,
} from '../../../lib/followCamera';
import type { RouteSampler } from '../../../lib/geo';
import { createOverviewBounds } from '../../../lib/nearbyCities';
import { resolveViewModeRendering } from '../../../lib/mapStyle';
import { easeOutCubic } from '../../../lib/animation';
import {
  getCameraResolutionScale,
  getLogicalViewport,
  toRenderZoom,
} from '../../../lib/camera/renderScale';
import type {
  BasemapApiKeys,
  BasemapSource,
  CameraMode,
  RouteLine,
  ViewMode,
} from '../../../types';
import type { NearbyCity } from '../../../lib/nearbyCities';

type OverviewPadding = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

type UseFollowCameraOptions = {
  mapRef: RefObject<maplibregl.Map | null>;
  cameraControlRef: { current: boolean };
  followCameraReadyRef: { current: boolean };
  followCameraTransitionUntilRef: { current: number };
  smoothedElevationRef: { current: number[] | null };
  apiKeys: BasemapApiKeys;
  basemapSource: BasemapSource;
  mapReady: boolean;
  routeLine: RouteLine | null;
  routeSampler: RouteSampler | null;
  previewWidth: number;
  previewHeight: number;
  aspectRatio: number;
  overviewCities: NearbyCity[];
  overviewPadding: OverviewPadding;
  cameraMode: CameraMode;
  currentPoint: Feature<Point> | null;
  progress: number;
  smoothCameraElevation: boolean;
  traveledDistanceKm: number;
  viewMode: ViewMode;
};

export function useFollowCamera({
  mapRef,
  cameraControlRef,
  followCameraReadyRef,
  followCameraTransitionUntilRef,
  smoothedElevationRef,
  apiKeys,
  basemapSource,
  mapReady,
  routeLine,
  routeSampler,
  previewWidth,
  previewHeight,
  aspectRatio,
  overviewCities,
  overviewPadding,
  cameraMode,
  currentPoint,
  progress,
  smoothCameraElevation,
  traveledDistanceKm,
  viewMode,
}: UseFollowCameraOptions) {
  /**
   * 相机路径独立于车辆轨迹：路线绘制仍用原始导航点，
   * 这里只把镜头中心平滑成一条确定性路径，预览和导出共用同一套算法。
   */
  const followCameraPath = useMemo(() => {
    const map = mapRef.current;

    if (
      !map ||
      !mapReady ||
      !routeLine ||
      !routeSampler ||
      previewWidth < 1 ||
      previewHeight < 1
    ) {
      return null;
    }

    const cameraScale = getCameraResolutionScale(previewWidth);
    const logicalViewport = getLogicalViewport(aspectRatio);
    const logicalPadding = {
      top: overviewPadding.top / cameraScale,
      right: overviewPadding.right / cameraScale,
      bottom: overviewPadding.bottom / cameraScale,
      left: overviewPadding.left / cameraScale,
    };
    const overviewCamera = map.cameraForBounds(
      createOverviewBounds(routeLine, overviewCities),
      {
        padding: logicalPadding,
        bearing: 0,
        pitch: 0,
      },
    );
    const scaleAdjustment = Math.log2(cameraScale);
    const logicalOverviewZoom = overviewCamera
      ? (overviewCamera.zoom ?? map.getZoom()) - scaleAdjustment
      : map.getZoom() - scaleAdjustment;
    const followZoom = Math.max(
      map.getMinZoom() + 0.4 - scaleAdjustment,
      Math.min(
        map.getMaxZoom() - 0.2 - scaleAdjustment,
        logicalOverviewZoom + 1,
      ),
    );

    return createFollowCameraPath(routeSampler, {
      followZoom,
      viewportWidth: logicalViewport.width,
      viewportHeight: logicalViewport.height,
    });
  }, [
    aspectRatio,
    apiKeys,
    basemapSource,
    mapReady,
    overviewCities,
    overviewPadding,
    previewHeight,
    previewWidth,
    routeLine,
    routeSampler,
  ]);

  /**
   * 平稳相机高度：地形加载后沿相机轨道采样 DEM 并做大窗口平滑。
   * 采样失败（flat 模式或瓦片不足）时保留 null，回退到默认地形跟随。
   */
  useEffect(() => {
    const map = mapRef.current;

    if (!smoothCameraElevation || !map || !mapReady || !followCameraPath) {
      smoothedElevationRef.current = null;
      if (map) {
        (map as unknown as { _elevationFreeze?: boolean })._elevationFreeze = false;
      }
      return;
    }

    const profile = buildSmoothedElevationProfile(map, followCameraPath);
    smoothedElevationRef.current = profile;

    if (profile) {
      followCameraPath.elevationProfile = profile;
    } else {
      (map as unknown as { _elevationFreeze?: boolean })._elevationFreeze = false;
    }
  }, [followCameraPath, mapReady, smoothCameraElevation, viewMode]);

  // 镜头切换或换路线后重新建立过渡节奏；不要把上一个视角的姿态带入新镜头。
  useEffect(() => {
    followCameraReadyRef.current = false;
    followCameraTransitionUntilRef.current = 0;
  }, [cameraMode, routeLine]);

  // 跟随或电影模式使用连续相机；车辆和覆盖层继续按播放进度逐帧更新。
  useEffect(() => {
    const map = mapRef.current;

    if (
      !map ||
      !mapReady ||
      !routeLine ||
      !followCameraPath ||
      !currentPoint ||
      progress <= 0 ||
      cameraMode === 'overview' ||
      // 电影模式的终点已经交给拉远动画，不能再让跟随相机抢回终点视野。
      (cameraMode === 'cinematic' && progress >= 1) ||
      !cameraControlRef.current
    ) {
      return;
    }

    const rendering = resolveViewModeRendering(viewMode);
    if (progress <= 0) {
      const firstStation = followCameraPath.stations[0];
      map.jumpTo({
        center: [firstStation.center[0], firstStation.center[1]],
        zoom: toRenderZoom(followCameraPath.zoom, previewWidth),
        bearing: FOLLOW_CAMERA_BEARING,
        pitch: rendering.pitch,
      });
      return;
    }

    const smoothCenter = sampleFollowCameraCenter(
      followCameraPath,
      traveledDistanceKm,
    );
    const centerLngLat: [number, number] = [smoothCenter.lng, smoothCenter.lat];

    if (!followCameraReadyRef.current) {
      followCameraReadyRef.current = true;
      followCameraTransitionUntilRef.current = performance.now() + 450;
      map.easeTo({
        center: centerLngLat,
        zoom: toRenderZoom(followCameraPath.zoom, previewWidth),
        pitch: rendering.pitch,
        duration: 450,
        easing: easeOutCubic,
      });
      return;
    }

    const now = performance.now();

    if (now < followCameraTransitionUntilRef.current) {
      return;
    }

    // 平稳相机高度：冻结 MapLibre 的自动地形抬升，写入预计算的平滑值。
    const mapInternal = map as unknown as { _elevationFreeze?: boolean };
    const smoothElevation = smoothCameraElevation
      ? sampleSmoothedElevation(followCameraPath, traveledDistanceKm)
      : null;
    mapInternal._elevationFreeze = smoothElevation !== null;
    if (smoothElevation !== null) {
      map.transform.elevation = smoothElevation;
    }

    // 每个播放帧只更新一次镜头；缩放、朝向和姿态固定，由平滑中心线驱动运动。
    map.jumpTo({
      center: centerLngLat,
      zoom: toRenderZoom(followCameraPath.zoom, previewWidth),
      bearing: FOLLOW_CAMERA_BEARING,
      pitch: rendering.pitch,
    });
  }, [
    cameraControlRef,
    cameraMode,
    currentPoint,
    followCameraPath,
    mapReady,
    progress,
    routeLine,
    smoothCameraElevation,
    traveledDistanceKm,
    viewMode,
  ]);

  return {
    followCameraPath,
  };
}
