import maplibregl from 'maplibre-gl';
import { drawRoundRect } from './canvasUtils';
import type { NearbyCity } from '../nearbyCities';
import { projectToScreen } from '../geo/screenProjection';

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
    const screen = projectToScreen(map, city.lngLat);
    if (
      !screen.inFront ||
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
