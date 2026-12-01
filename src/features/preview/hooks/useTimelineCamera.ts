import { useEffect, useMemo, useRef } from 'react';
import type { RefObject } from 'react';
import type maplibregl from 'maplibre-gl';
import {
  applyCameraMotion,
  createDwellCameraMotion,
  sampleCameraMotion,
  type CameraZoomKeyframe,
  type ItineraryTimeline,
} from '../../../lib/timeline';
import { toRenderZoom } from '../../../lib/camera/renderScale';

type UseTimelineCameraOptions = {
  mapRef: RefObject<maplibregl.Map | null>;
  mapReady: boolean;
  cameraZoomKeyframes: CameraZoomKeyframe[];
  elapsedSeconds: number;
  renderWidth: number;
  timeline: ItineraryTimeline | null;
  dwellCameraMotion: boolean;
  enabled?: boolean;
  cameraPitchOverrideRef: { current: { active: boolean; value: number | null } };
};

/**
 * 自定义镜头轨道是最高优先级：只在播放时间变化或关键帧变化时接管镜头，
 * 用户在静止状态下手动缩放不会被重复拉回关键帧。
 */
export function useTimelineCamera({
  mapRef,
  mapReady,
  cameraZoomKeyframes,
  elapsedSeconds,
  renderWidth,
  timeline,
  dwellCameraMotion,
  enabled = true,
  cameraPitchOverrideRef,
}: UseTimelineCameraOptions) {
  const cameraMotion = useMemo(
    () => sampleCameraMotion(cameraZoomKeyframes, elapsedSeconds),
    [cameraZoomKeyframes, elapsedSeconds],
  );
  const dwellMotion = useMemo(
    () => (
      dwellCameraMotion && timeline
        ? createDwellCameraMotion(timeline, elapsedSeconds)
        : null
    ),
    [dwellCameraMotion, elapsedSeconds, timeline],
  );
  const signature = !cameraMotion && !dwellMotion
    ? ''
    : `${elapsedSeconds.toFixed(4)}:${JSON.stringify(cameraMotion)}:${JSON.stringify(dwellMotion)}`;
  const appliedSignatureRef = useRef('');

  cameraPitchOverrideRef.current = {
    active: cameraMotion?.pitch !== undefined || dwellMotion !== null,
    value: cameraMotion?.pitch ?? null,
  };

  useEffect(() => {
    const map = mapRef.current;

    if (!map || !mapReady || !enabled) {
      return;
    }

    if (!cameraMotion && !dwellMotion) {
      return;
    }

    if (appliedSignatureRef.current === signature) {
      return;
    }

    appliedSignatureRef.current = signature;
    const nextCamera = applyCameraMotion(
      {
        center: map.getCenter(),
        zoom: map.getZoom(),
        bearing: map.getBearing(),
        pitch: map.getPitch(),
      },
      cameraMotion,
      dwellMotion,
    );

    map.jumpTo({
      center: nextCamera.center,
      zoom: Math.min(
        map.getMaxZoom(),
        Math.max(
          map.getMinZoom(),
          toRenderZoom(nextCamera.zoom, renderWidth),
        ),
      ),
      bearing: nextCamera.bearing,
      pitch: Math.min(85, Math.max(0, nextCamera.pitch)),
    });
  }, [
    cameraMotion,
    dwellCameraMotion,
    dwellMotion,
    enabled,
    mapReady,
    mapRef,
    signature,
  ]);

  return cameraMotion;
}
