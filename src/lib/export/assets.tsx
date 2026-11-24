import { renderToStaticMarkup } from 'react-dom/server';
import { loadCloudSourceImages } from '../../graphics/CloudLayer';
import { StopMarkerShape } from '../../graphics/StopMarker';
import { VehicleMarkerShape } from '../../graphics/VehicleMarker';
import type { ResolvedRouteAppearance } from '../../types';
import type { ExportSnapshot } from '../exportSnapshot';
import { getRouteVehicleGlowColor } from '../routeAppearance';
import type { RendererAssets } from './types';

function svgToDataUrl(markup: string, viewBox = '0 0 24 24') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${markup}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function loadImage(source: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('资源加载失败。'));
    image.src = source;
  });
}

async function prepareSvgImage(
  cache: Map<string, HTMLImageElement>,
  key: string,
  markup: string,
  viewBox = '0 0 24 24',
) {
  const existing = cache.get(key);
  if (existing) {
    return existing;
  }

  const image = await loadImage(svgToDataUrl(markup, viewBox));
  cache.set(key, image);
  return image;
}

export async function createRendererAssets(snapshot: ExportSnapshot) {
  const clouds = snapshot.showClouds ? await loadCloudSourceImages() : [];
  return {
    clouds,
    markerImages: new Map<string, HTMLImageElement>(),
    vehicleImages: new Map<string, HTMLImageElement>(),
  };
}

export async function loadExportAssets(
  snapshot: ExportSnapshot,
  routeTheme: ResolvedRouteAppearance,
  assets: RendererAssets,
) {
  await prepareSvgImage(
    assets.vehicleImages,
    snapshot.vehicleIcon,
    renderToStaticMarkup(
      <VehicleMarkerShape
        icon={snapshot.vehicleIcon}
        scaleFactor={1}
        glowColor={getRouteVehicleGlowColor(routeTheme)}
      />,
    ),
    '0 0 40 72',
  );

  for (const [markerIndex, marker] of snapshot.places.entries()) {
    const markerStyle = marker.markerStyle ?? snapshot.markerStyle;
    if (markerStyle === 'dot') {
      continue;
    }

    await prepareSvgImage(
      assets.markerImages,
      `${markerStyle}-${markerIndex + 1}`,
      renderToStaticMarkup(
        <StopMarkerShape style={markerStyle} number={markerIndex + 1} size={1} />,
      ),
    );
  }
}
