import { calculateCloudDrift } from '../animation';
import type { AtmosphereRendering } from './atmosphere';

export function drawClouds(
  context: CanvasRenderingContext2D,
  clouds: HTMLImageElement[],
  width: number,
  height: number,
  elapsedSeconds: number,
  atmosphere: AtmosphereRendering,
) {
  if (!clouds.length) {
    return;
  }

  const drift = calculateCloudDrift(elapsedSeconds);
  const driftX = drift.x * width;
  const driftY = drift.y * height;
  const cloudSpecs = [
    { x: 0.14, y: 0.1, size: 0.42, opacity: 0.58, shadow: true },
    { x: 0.64, y: 0.2, size: 0.46, opacity: 0.52, shadow: true },
    { x: 0.2, y: 0.8, size: 0.36, opacity: 0.7, shadow: false },
    { x: 0.76, y: 0.85, size: 0.28, opacity: 0.64, shadow: false },
  ];

  context.save();
  context.filter = atmosphere.cloud === 'none' ? 'none' : atmosphere.cloud;

  cloudSpecs.forEach((spec, index) => {
    const cloud = clouds[index % clouds.length];
    const cloudWidth = spec.size * width;
    const cloudHeight = cloudWidth * 0.6;
    const centerX = spec.x * width + driftX;
    const centerY = spec.y * height + driftY;

    if (spec.shadow) {
      const shadowX = centerX + cloudWidth * 0.12;
      const shadowY = centerY + cloudWidth * 0.1;
      const shadowWidth = cloudWidth * 0.78;
      const shadowHeight = cloudWidth * 0.4;
      const gradient = context.createRadialGradient(
        shadowX,
        shadowY,
        0,
        shadowX,
        shadowY,
        Math.max(shadowWidth, shadowHeight) / 2,
      );
      gradient.addColorStop(0, 'rgba(10, 18, 28, 0.16)');
      gradient.addColorStop(0.42, 'rgba(10, 18, 28, 0.07)');
      gradient.addColorStop(0.88, 'rgba(10, 18, 28, 0)');
      context.globalAlpha = atmosphere.cloudOpacity;
      context.fillStyle = gradient;
      context.beginPath();
      context.ellipse(
        shadowX,
        shadowY,
        shadowWidth / 2,
        shadowHeight / 2,
        0,
        0,
        Math.PI * 2,
      );
      context.fill();
    }

    context.globalAlpha = spec.opacity * atmosphere.cloudOpacity;
    context.drawImage(
      cloud,
      centerX - cloudWidth / 2,
      centerY - cloudHeight / 2,
      cloudWidth,
      cloudHeight,
    );
  });

  context.restore();
}
