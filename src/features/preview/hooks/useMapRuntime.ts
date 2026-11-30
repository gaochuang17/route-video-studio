import { useEffect, useRef, useState } from 'react';
import type { RefObject } from 'react';
import maplibregl from 'maplibre-gl';
import type {
  AspectRatio,
  BasemapApiKeys,
  BasemapSource,
  ViewMode,
} from '../../../types';
import {
  applyBasemapLabelVisibility,
  applyRouteTerrain,
  isVectorBasemap,
  resolveBasemapStyle,
  resolveViewModeRendering,
} from '../../../lib/mapStyle';
import { createStyleSignature } from '../lib/mapRuntime';

export const CHINA_OVERVIEW = {
  bounds: [
    [73.5, 15.5],
    [135.5, 53.5],
  ] as [[number, number], [number, number]],
  center: [104.5, 35.8] as [number, number],
  zoom: 3.6,
};

type UseMapRuntimeOptions = {
  containerRef: RefObject<HTMLDivElement | null>;
  basemapSource: BasemapSource;
  apiKeys: BasemapApiKeys;
  viewMode: ViewMode;
  showBasemapLabels: boolean;
  aspectRatio: AspectRatio;
  cameraPitchOverrideRef: { current: { active: boolean; value: number | null } };
};

export function useMapRuntime({
  containerRef,
  basemapSource,
  apiKeys,
  viewMode,
  showBasemapLabels,
  aspectRatio,
  cameraPitchOverrideRef,
}: UseMapRuntimeOptions) {
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapVersion, setMapVersion] = useState(0);
  const [previewSize, setPreviewSize] = useState({ width: 0, height: 0 });
  // 底图切换跟踪已应用的源；styleLoading 驱动加载提示。
  const [styleLoading, setStyleLoading] = useState(false);
  const [basemapError, setBasemapError] = useState('');
  // 用户手动操作后暂停自动相机；按全景或重新播放时恢复镜头控制。
  const cameraControlRef = useRef(true);
  const appliedStyleSignatureRef = useRef('');
  // 只保存当前底图的有效上限；路线视野变化时不重建底图样式。
  const basemapMaxZoomRef = useRef(19);
  // 地图连续事件合并到下一帧，避免拖拽和滚轮被同步重绘阻塞。
  const transformFrameRef = useRef(0);

  useEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    // 初始化只在挂载时读取当时的底图源；后续切换由 setStyle 处理，不重建地图。
    const initialBasemap = resolveBasemapStyle(basemapSource, apiKeys);
    basemapMaxZoomRef.current = initialBasemap.maxZoom;
    appliedStyleSignatureRef.current = createStyleSignature(
      basemapSource,
      initialBasemap.style,
    );
    setBasemapError('');
    const map = new maplibregl.Map({
      container,
      style: initialBasemap.style,
      center: CHINA_OVERVIEW.center,
      zoom: CHINA_OVERVIEW.zoom,
      minZoom: 2,
      maxZoom: initialBasemap.maxZoom,
      bearing: 0,
      pitch: 0,
      maxPitch: 85,
      // 开启平移和缩放；倾斜只由视角模式控制，避免手动姿态破坏构图。
      interactive: true,
      dragPan: true,
      scrollZoom: true,
      doubleClickZoom: true,
      touchZoomRotate: true,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      attributionControl: false,
      fadeDuration: 0,
      preserveDrawingBuffer: true,
    });
    mapRef.current = map;

    const handleTransform = () => {
      if (transformFrameRef.current) {
        return;
      }

      transformFrameRef.current = window.requestAnimationFrame(() => {
        transformFrameRef.current = 0;
        setMapVersion((value) => value + 1);
      });
    };
    // 样式加载完成会触发 styledata；这里同时刷新覆盖层投影并解除加载提示。
    const handleStyleData = () => {
      handleTransform();

      if (map.isStyleLoaded()) {
        setStyleLoading(false);
        setBasemapError('');
      }
    };
    const handleMapError = () => {
      setBasemapError('底图加载失败，请检查 API Key 和网络。');
    };
    const pauseCameraControl = () => {
      cameraControlRef.current = false;
    };

    map.on('load', () => setMapReady(true));
    map.on('move', handleTransform);
    map.on('resize', handleTransform);
    map.on('styledata', handleStyleData);
    map.on('error', handleMapError);
    map.on('dragstart', pauseCameraControl);
    map.on('wheel', pauseCameraControl);
    map.on('touchstart', pauseCameraControl);

    return () => {
      map.off('move', handleTransform);
      map.off('resize', handleTransform);
      map.off('styledata', handleStyleData);
      map.off('error', handleMapError);
      map.off('dragstart', pauseCameraControl);
      map.off('wheel', pauseCameraControl);
      map.off('touchstart', pauseCameraControl);
      if (transformFrameRef.current) {
        window.cancelAnimationFrame(transformFrameRef.current);
        transformFrameRef.current = 0;
      }
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // 切换底图源时保留地图实例，仅替换样式；相机保持不动，覆盖层随 styledata 重新投影。
  useEffect(() => {
    const map = mapRef.current;
    const resolved = resolveBasemapStyle(basemapSource, apiKeys);
    const styleSignature = createStyleSignature(
      basemapSource,
      resolved.style,
    );

    if (!map || !mapReady || appliedStyleSignatureRef.current === styleSignature) {
      return;
    }

    appliedStyleSignatureRef.current = styleSignature;

    setStyleLoading(true);
    setBasemapError('');
    basemapMaxZoomRef.current = resolved.maxZoom;

    map.setMaxZoom(resolved.maxZoom);

    // 底图源之间结构完全不同，关闭 diff 以免增量合并出现残留图层。
    map.setStyle(resolved.style, { diff: false });

    // 部分矢量样式最后一次 styledata 时仍未完全就绪；idle 是更可靠的完成信号。
    map.once('idle', () => {
      if (appliedStyleSignatureRef.current === styleSignature) {
        setStyleLoading(false);
        // setStyle 会移除运行时 DEM，样式完全静止后在这里补挂一次，
        // 避免 React effect 只在 styleLoading 变化时执行而错过最终加载时机。
        applyRouteTerrain(map, viewMode);
      }
    });

    // 远端矢量样式偶发不再派发 idle；这里只解除当前签名对应的等待状态。
    const loadingFallback = window.setTimeout(() => {
      if (appliedStyleSignatureRef.current === styleSignature) {
        setStyleLoading(false);
        applyRouteTerrain(map, viewMode);
      }
    }, 4000);

    return () => window.clearTimeout(loadingFallback);
  }, [apiKeys, basemapSource, mapReady, viewMode]);

  /**
   * 标注开关在样式加载完成后生效；切换矢量源时，新样式返回后会再应用一次。
   * 这里的 styleLoading 只作为“当前样式已可用”的轻量信号。
   */
  useEffect(() => {
    const map = mapRef.current;

    if (
      !map ||
      !mapReady ||
      !isVectorBasemap(basemapSource, apiKeys)
    ) {
      return;
    }

    applyBasemapLabelVisibility(map, showBasemapLabels);
  }, [
    basemapSource,
    apiKeys,
    mapReady,
    mapVersion,
    showBasemapLabels,
    styleLoading,
  ]);

  // 视角切换同时控制相机 pitch 与地形夸张度；底图重载后由同一入口恢复 3D。
  useEffect(() => {
    const map = mapRef.current;

    if (!map || !mapReady || styleLoading) {
      return;
    }

    const rendering = resolveViewModeRendering(viewMode);
    applyRouteTerrain(map, viewMode);

    // Pitch 关键帧和停留微动拥有更高优先级；这里不能把自定义姿态拉回视角档位。
    if (cameraPitchOverrideRef.current.active) {
      return;
    }

    if (Math.abs(map.getPitch() - rendering.pitch) > 0.2) {
      map.easeTo({ pitch: rendering.pitch, duration: 360 });
    }
  }, [
    basemapSource,
    mapReady,
    mapVersion,
    styleLoading,
    viewMode,
  ]);

  useEffect(() => {
    const element = containerRef.current;

    if (!element) {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];

      if (entry) {
        setPreviewSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  // 画幅改变后先同步 MapLibre 画布；previewSize 更新后会触发重新取景。
  useEffect(() => {
    mapRef.current?.resize();
  }, [aspectRatio]);

  return {
    basemapError,
    cameraControlRef,
    basemapMaxZoomRef,
    mapReady,
    mapRef,
    mapVersion,
    previewSize,
    styleLoading,
  };
}
