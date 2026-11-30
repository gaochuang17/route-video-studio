import maplibregl from 'maplibre-gl';
import {
  applyBasemapLabelVisibility,
  applyRouteTerrain,
  resolveBasemapStyle,
} from '../mapStyle';
import type { ExportSnapshot } from '../exportSnapshot';
import type { ExportMapSession } from './types';

export function sleep(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function waitForMapEvent(
  map: maplibregl.Map,
  event: string,
  timeout = 1600,
  signal?: AbortSignal,
) {
  return new Promise<void>((resolve, reject) => {
    let done = false;
    let timer = 0;
    const finish = (error?: Error) => {
      if (done) {
        return;
      }
      done = true;
      map.off(event, finish);
      window.clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);

      if (error) {
        reject(error);
      } else {
        resolve();
      }
    };
    const onAbort = () => {
      finish(new DOMException('导出已取消。', 'AbortError'));
    };

    signal?.addEventListener('abort', onAbort, { once: true });
    timer = window.setTimeout(() => finish(), timeout);
    // MapLibre 会把事件对象传给监听器；这里只把显式 abort 作为 rejection。
    map.once(event, () => finish());
  });
}

/** MapLibre 的 idle 才代表当前视野内瓦片和样式工作完成；render 只表示画了一帧。 */
export async function waitForMapIdle(
  map: maplibregl.Map,
  signal: AbortSignal,
  timeout = 7000,
) {
  await waitForMapEvent(map, 'idle', timeout, signal);
}

export async function createExportMap(
  snapshot: ExportSnapshot,
  width: number,
  height: number,
  signal: AbortSignal,
): Promise<ExportMapSession> {
  const stage = document.createElement('div');
  stage.className = 'preview-stage export-map-stage';
  stage.dataset.atmosphere = snapshot.atmosphere;
  stage.dataset.basemapSource = snapshot.basemapSource;
  const container = document.createElement('div');
  container.className = 'map-container';
  stage.appendChild(container);
  Object.assign(stage.style, {
    position: 'fixed',
    left: '0',
    top: '0',
    width: `${width}px`,
    height: `${height}px`,
    zIndex: '-1',
    // 完全透明会被部分浏览器跳过绘制；接近透明仍保持 WebGL 画布可渲染。
    opacity: '0.005',
    transform: 'translate3d(-200vw, 0, 0)',
    pointerEvents: 'none',
  } satisfies Partial<CSSStyleDeclaration>);
  document.body.appendChild(stage);

  let map: maplibregl.Map | undefined;
  const resolved = resolveBasemapStyle(snapshot.basemapSource, snapshot.apiKeys);

  try {
    map = new maplibregl.Map({
      container,
      style: resolved.style,
      center: [85, 44],
      zoom: 6,
      minZoom: 2,
      maxZoom: resolved.maxZoom,
      bearing: 0,
      pitch: 0,
      maxPitch: 85,
      interactive: false,
      attributionControl: false,
      fadeDuration: 0,
      preserveDrawingBuffer: true,
    });
    map.resize();
    await waitForMapEvent(map, 'load', 12000, signal);
    applyRouteTerrain(map, snapshot.viewMode);

    await waitForMapIdle(map, signal, 12000);
    if (typeof resolved.style === 'string') {
      applyBasemapLabelVisibility(map, snapshot.showBasemapLabels);
      await waitForMapIdle(map, signal, 7000);
    }

    return { map, stage };
  } catch (error) {
    map?.remove();
    stage.remove();
    throw error;
  }
}
