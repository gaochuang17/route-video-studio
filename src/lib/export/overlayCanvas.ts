import maplibregl from 'maplibre-gl';
import { drawRoundRect } from './canvasUtils';
import type { NearbyCity } from '../nearbyCities';
import type { ExportSnapshot } from '../exportSnapshot';

export function drawNearbyCities(
  context: CanvasRenderingContext2D,
  map: maplibregl.Map,
  cities: NearbyCity[],
  width: number,
  height: number,
) {
  const scaleFactor = width / 1080;

  context.save();
  context.textAlign = 'center';
  context.textBaseline = 'middle';

  cities.forEach((city) => {
    const screen = map.project(city.lngLat);
    if (
      screen.x < -32 ||
      screen.x > width + 32 ||
      screen.y < -32 ||
      screen.y > height + 32
    ) {
      return;
    }

    context.fillStyle = 'rgba(0, 0, 0, 0.55)';
    context.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    context.lineWidth = 1.8 * scaleFactor;
    context.beginPath();
    context.arc(screen.x, screen.y, 4.5 * scaleFactor, 0, Math.PI * 2);
    context.fill();
    context.stroke();

    const fontSize = 13.5 * scaleFactor;
    context.font = `560 ${fontSize}px system-ui, -apple-system, "PingFang SC", sans-serif`;
    const textWidth = context.measureText(city.name).width;
    const paddingX = 10 * scaleFactor;
    const paddingY = 5 * scaleFactor;
    const labelWidth = textWidth + paddingX * 2;
    const labelHeight = fontSize + paddingY * 2;
    const labelX = screen.x - labelWidth / 2;
    const labelY = screen.y - 14 * scaleFactor - labelHeight;
    context.fillStyle = 'rgba(255, 255, 255, 0.72)';
    drawRoundRect(
      context,
      labelX,
      labelY,
      labelWidth,
      labelHeight,
      7 * scaleFactor,
    );
    context.fill();
    context.fillStyle = 'rgba(20, 30, 40, 0.78)';
    context.fillText(city.name, screen.x, labelY + labelHeight / 2);
  });

  context.restore();
}

export function drawRouteStatus(
  context: CanvasRenderingContext2D,
  snapshot: ExportSnapshot,
  traveledDistanceKm: number,
  width: number,
  height: number,
) {
  if (snapshot.routeDistanceKm <= 0) {
    return;
  }

  const scaleFactor = width / 1080;
  const text = `${traveledDistanceKm.toFixed(1)} / ${snapshot.routeDistanceKm.toFixed(1)} km`;
  const fontSize = 13 * scaleFactor;

  context.save();
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = `500 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  const textWidth = context.measureText(text).width;
  const boxWidth = textWidth + 20 * scaleFactor;
  const boxHeight = fontSize + 12 * scaleFactor;
  const boxX = width - 30 * scaleFactor - boxWidth;
  const boxY = height - 28 * scaleFactor - boxHeight;
  context.fillStyle = 'rgba(20, 28, 24, 0.72)';
  drawRoundRect(context, boxX, boxY, boxWidth, boxHeight, 4 * scaleFactor);
  context.fill();
  context.fillStyle = '#f7f3e7';
  context.fillText(text, boxX + boxWidth / 2, boxY + boxHeight / 2);
  context.restore();
}
