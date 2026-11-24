import { useEffect, useState } from 'react';
import { calculateCloudDrift } from '../lib/animation';

export type CloudSpec = {
  startX: number;
  startY: number;
  size: number;
  opacity: number;
  seed: number;
  shadow: boolean;
};

type CloudPuff = {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
};

/**
 * 云朵布局复刻旧项目：位置和尺寸用视口比例表达，
 * seed 只决定形状，不参与漂移，保证每次播放轮廓稳定。
 */
export const CLOUD_SPECS: CloudSpec[] = [
  { startX: 0.14, startY: 0.1, size: 0.42, opacity: 0.58, seed: 3, shadow: true },
  { startX: 0.64, startY: 0.2, size: 0.46, opacity: 0.52, seed: 17, shadow: true },
  { startX: 0.2, startY: 0.8, size: 0.36, opacity: 0.7, seed: 41, shadow: false },
  { startX: 0.76, startY: 0.85, size: 0.28, opacity: 0.64, seed: 29, shadow: false },
];

/**
 * 用确定性伪随机数生成相互重叠的云泡。
 * 相同 seed 每次生成完全一致的云团；位移滤镜只扰动轮廓，不会打断云体。
 */
const createCloudPuffs = (seed: number): CloudPuff[] => {
  let state = seed * 0.618 + 11;
  const random = () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
  const puffs: CloudPuff[] = [];

  // 底层云泡更大且重叠，形成致密主质量和近似平坦的云底。
  const baseY = 0.58 + random() * 0.07;
  const baseCount = 5 + Math.round(random() * 2);
  for (let index = 0; index < baseCount; index += 1) {
    puffs.push({
      cx: 0.18 + (index / (baseCount - 1)) * 0.64 + (random() - 0.5) * 0.06,
      cy: baseY + (random() - 0.5) * 0.09,
      rx: 0.16 + random() * 0.09,
      ry: 0.11 + random() * 0.07,
    });
  }

  // 中层云泡负责顶部起伏，让不同 seed 的主要轮廓明显不同。
  const topCount = 4 + Math.round(random() * 2);
  for (let index = 0; index < topCount; index += 1) {
    puffs.push({
      cx: 0.26 + random() * 0.5,
      cy: 0.32 + random() * 0.18,
      rx: 0.11 + random() * 0.1,
      ry: 0.1 + random() * 0.08,
    });
  }

  // 小云泡补充轮廓，避免所有云都呈现相似的大椭圆剪影。
  const accentCount = 3 + Math.round(random() * 2);
  for (let index = 0; index < accentCount; index += 1) {
    puffs.push({
      cx: 0.2 + random() * 0.6,
      cy: 0.25 + random() * 0.28,
      rx: 0.06 + random() * 0.07,
      ry: 0.055 + random() * 0.06,
    });
  }

  return puffs;
};

// 云体和云底阴影都预生成，避免动画重绘时重复执行随机数。
const CLOUD_SHAPES = CLOUD_SPECS.map(({ seed }) => createCloudPuffs(seed));
const CLOUD_SHADING_SHAPES = CLOUD_SPECS.map(({ seed }) =>
  createCloudPuffs(seed + 3).slice(0, 5),
);

// 云源独立栅格化一次；预览最大 1440px，这里保留足够的细节余量。
const CLOUD_SOURCE_WIDTH = 1440;
const CLOUD_SOURCE_HEIGHT = 864;

/**
 * 把旧项目的 SVG 分形云生成为独立图片源。
 * turbulence 和 displacement 只解码一次，后续动画只位移图片图层。
 */
const buildCloudSource = (cloudIndex: number, seed: number) => {
  const puffs = CLOUD_SHAPES[cloudIndex];
  const shadingPuffs = CLOUD_SHADING_SHAPES[cloudIndex];
  const id = `route-cloud-${cloudIndex}`;

  const gradientDefs = `
    <radialGradient id="${id}-puff" cx="50%" cy="45%" r="55%">
      <stop offset="0%" stop-color="#fff" stop-opacity="1" />
      <stop offset="46%" stop-color="#fff" stop-opacity="0.97" />
      <stop offset="72%" stop-color="#fff" stop-opacity="0.82" />
      <stop offset="100%" stop-color="#fff" stop-opacity="0" />
    </radialGradient>
    <radialGradient id="${id}-shade" cx="50%" cy="50%" r="55%">
      <stop offset="0%" stop-color="#dce4ee" stop-opacity="0.72" />
      <stop offset="70%" stop-color="#dce4ee" stop-opacity="0.18" />
      <stop offset="100%" stop-color="#dce4ee" stop-opacity="0" />
    </radialGradient>
  `;

  const maskDef = `
    <filter id="${id}-mask-soften" x="-25%" y="-25%" width="150%" height="150%">
      <feGaussianBlur stdDeviation="${Math.max(3, CLOUD_SOURCE_WIDTH * 0.006)}" />
    </filter>
    <mask id="${id}-detail-mask" maskUnits="userSpaceOnUse" x="-25%" y="-25%" width="150%" height="150%">
      <g filter="url(#${id}-mask-soften)">
        ${puffs
          .map(
            (puff) => `
              <ellipse
                cx="${puff.cx * CLOUD_SOURCE_WIDTH}"
                cy="${puff.cy * CLOUD_SOURCE_HEIGHT}"
                rx="${puff.rx * CLOUD_SOURCE_WIDTH * 0.82}"
                ry="${puff.ry * CLOUD_SOURCE_HEIGHT * 0.82}"
                fill="#fff"
              />
            `,
          )
          .join('')}
      </g>
    </mask>
  `;

  const shapeDef = `
    <filter id="${id}-shape" x="-25%" y="-25%" width="150%" height="150%">
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.016 0.023"
        numOctaves="4"
        seed="${seed}"
        result="displacementNoise"
      />
      <feDisplacementMap
        in="SourceGraphic"
        in2="displacementNoise"
        scale="${CLOUD_SOURCE_WIDTH * 0.1}"
        xChannelSelector="R"
        yChannelSelector="G"
        result="irregular"
      />
      <feGaussianBlur
        in="irregular"
        stdDeviation="${Math.max(1.5, CLOUD_SOURCE_WIDTH * 0.004)}"
      />
    </filter>
  `;

  const detailDef = `
    <filter id="${id}-detail" x="-25%" y="-25%" width="150%" height="150%">
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.028 0.038"
        numOctaves="3"
        seed="${seed + 9}"
      />
      <feColorMatrix
        type="matrix"
        values="0 0 0 0 0.82  0 0 0 0 0.84  0 0 0 0 0.88  0 0 0 2 -0.6"
      />
      <feGaussianBlur stdDeviation="${Math.max(1, CLOUD_SOURCE_WIDTH * 0.002)}" />
    </filter>
  `;

  const cloudShapes = puffs
    .map(
      (puff) => `
        <ellipse
          cx="${puff.cx * CLOUD_SOURCE_WIDTH}"
          cy="${puff.cy * CLOUD_SOURCE_HEIGHT}"
          rx="${puff.rx * CLOUD_SOURCE_WIDTH}"
          ry="${puff.ry * CLOUD_SOURCE_HEIGHT}"
          fill="url(#${id}-puff)"
        />
      `,
    )
    .join('');

  const shadingShapes = shadingPuffs
    .map(
      (puff) => `
        <ellipse
          cx="${(0.26 + puff.cx * 0.48) * CLOUD_SOURCE_WIDTH}"
          cy="${(puff.cy * 0.32 + 0.52) * CLOUD_SOURCE_HEIGHT}"
          rx="${puff.rx * 0.82 * CLOUD_SOURCE_WIDTH}"
          ry="${puff.ry * 0.46 * CLOUD_SOURCE_HEIGHT}"
          fill="url(#${id}-shade)"
        />
      `,
    )
    .join('');

  const svg = `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="${CLOUD_SOURCE_WIDTH}"
      height="${CLOUD_SOURCE_HEIGHT}"
      viewBox="0 0 ${CLOUD_SOURCE_WIDTH} ${CLOUD_SOURCE_HEIGHT}"
    >
      <defs>${gradientDefs}${maskDef}${shapeDef}${detailDef}</defs>
      <g filter="url(#${id}-shape)">${cloudShapes}</g>
      <g filter="url(#${id}-shape)" opacity="0.16">${shadingShapes}</g>
      <g mask="url(#${id}-detail-mask)">
        <rect
          width="100%"
          height="100%"
          filter="url(#${id}-detail)"
          opacity="0.13"
          style="mix-blend-mode:multiply"
        />
      </g>
    </svg>
  `;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

export const CLOUD_SOURCES = CLOUD_SPECS.map((spec, index) =>
  buildCloudSource(index, spec.seed),
);

// Chrome 对 SVG turbulence 滤镜的截图栅格化较慢，这里转换成普通位图缓存。
let cloudBitmapPromise: Promise<string[]> | null = null;

const rasterizeCloudSource = (source: string) =>
  new Promise<string>((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = CLOUD_SOURCE_WIDTH;
      canvas.height = CLOUD_SOURCE_HEIGHT;
      const context = canvas.getContext('2d');

      if (!context) {
        reject(new Error('Cloud canvas context is unavailable.'));
        return;
      }

      context.drawImage(image, 0, 0, CLOUD_SOURCE_WIDTH, CLOUD_SOURCE_HEIGHT);
      resolve(canvas.toDataURL('image/png'));
    };
    image.onerror = () => reject(new Error('Cloud source failed to load.'));
    image.src = source;
  });

const getCloudBitmapSources = () => {
  if (!cloudBitmapPromise) {
    cloudBitmapPromise = Promise.all(CLOUD_SOURCES.map(rasterizeCloudSource));
  }

  return cloudBitmapPromise;
};

/** 导出器复用同一组云源；这里返回可离屏绘制的位图。 */
export async function loadCloudSourceImages(): Promise<HTMLImageElement[]> {
  const sources = await getCloudBitmapSources();

  return Promise.all(
    sources.map(
      (source) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = () => reject(new Error('云雾资源加载失败。'));
          image.src = source;
        }),
    ),
  );
}

type CloudLayerProps = {
  width: number;
  height: number;
  elapsedSeconds: number;
};

/**
 * 云层夹在地图和路线之间；漂移速度统一按真实秒数换算，
 * 因此修改视频总时长不会改变云朵的每秒移动距离。
 */
export function CloudLayer({
  width,
  height,
  elapsedSeconds,
}: CloudLayerProps) {
  const [cloudSources, setCloudSources] = useState(CLOUD_SOURCES);
  const drift = calculateCloudDrift(elapsedSeconds);
  const driftX = drift.x * width;
  const driftY = drift.y * height;
  const clouds = CLOUD_SPECS.map((spec) => ({
    ...spec,
    anchorX: spec.startX * width,
    anchorY: spec.startY * height,
    size: spec.size * width,
  }));

  useEffect(() => {
    let cancelled = false;

    getCloudBitmapSources()
      .then((sources) => {
        if (!cancelled) {
          setCloudSources(sources);
        }
      })
      .catch(() => {
        // 转换失败时继续使用 SVG 云源，动画功能不应被缓存过程阻断。
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className={cloudStyles.layer} aria-hidden="true">
      {clouds.map((cloud, index) => (
        <div key={`cloud-${cloud.seed}`}>
          {cloud.shadow ? (
            // 地面投影只给上方两朵大云，避免画面下半部分过灰。
            <div
              className={cloudStyles.groundShadow}
              style={{
                left: cloud.anchorX + cloud.size * 0.12,
                top: cloud.anchorY + cloud.size * 0.1,
                width: cloud.size * 0.78,
                height: cloud.size * 0.4,
                transform: `translate(-50%, -50%) translate3d(${driftX}px, ${driftY}px, 0)`,
              }}
            />
          ) : null}

          <div
            className={cloudStyles.body}
            style={{
              left: cloud.anchorX,
              top: cloud.anchorY,
              width: cloud.size,
              height: cloud.size * 0.6,
              opacity: cloud.opacity,
              backgroundImage: `url("${cloudSources[index]}")`,
              backgroundSize: '100% 100%',
              transform: `translate(-50%, -50%) translate3d(${driftX}px, ${driftY}px, 0)`,
              willChange: 'transform',
            }}
          />
        </div>
      ))}
    </div>
  );
}
import cloudStyles from './CloudLayer.module.css';

