import type { VehicleIcon } from '../types';
import type { ReactNode } from 'react';
import glyphStyles from './VehicleGlyph.module.css';

/** 面板选择器使用完整短名；地图端只消费图标形状。 */
export const VEHICLE_ICON_OPTIONS: Array<{
  id: VehicleIcon;
  name: string;
}> = [
  { id: 'none', name: '无' },
  { id: 'dot', name: '光点' },
  { id: 'car', name: '轿车' },
  { id: 'suv', name: '越野' },
  { id: 'camper', name: '房车' },
  { id: 'motorcycle', name: '摩托' },
  { id: 'bicycle', name: '骑行' },
  { id: 'hiker', name: '徒步' },
  { id: 'boat', name: '船' },
  { id: 'plane', name: '飞机' },
];

export const DEFAULT_VEHICLE_ICON: VehicleIcon = 'none';

export function getVehicleIconName(value: VehicleIcon): string {
  return VEHICLE_ICON_OPTIONS.find((option) => option.id === value)?.name ?? '';
}

type VehicleGlyphProps = {
  icon: VehicleIcon;
  className?: string;
};

/**
 * 全部载体沿用同一张俯视图网格，顶部是行进方向。
 * 这里直接使用固定色，保证不同路线风格下图标轮廓都足够清晰。
 */
const VEHICLE_ICON_SHAPES: Record<VehicleIcon, ReactNode> = {
  none: (
    <>
      <circle
        cx="20"
        cy="36"
        r="21"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeDasharray="5 6"
        opacity="0.5"
      />
      <path
        d="M10 46 C15 39 25 33 30 26"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.72"
      />
    </>
  ),
  dot: (
    <>
      <circle
        cx="20"
        cy="36"
        r="14"
        fill="#1a6dff"
        opacity="0.18"
      />
      <circle
        cx="20"
        cy="36"
        r="8"
        fill="#ffffff"
        stroke="#1a6dff"
        strokeWidth="3"
      />
      <circle cx="20" cy="36" r="3.2" fill="#1a6dff" />
    </>
  ),
  car: (
    <>
      <rect
        x="4"
        y="2"
        width="32"
        height="68"
        rx="16"
        fill="#f7fafc"
        stroke="#b9c6d2"
        strokeWidth="1.4"
      />
      <path
        d="M9 22 C9 15 13 11 20 11 C27 11 31 15 31 22 L31 28 C31 29.6 30 30.6 28.2 30.6 H11.8 C10 30.6 9 29.6 9 28 Z"
        fill="#2b3c4d"
        opacity="0.88"
      />
      <rect
        x="11"
        y="35"
        width="18"
        height="22"
        rx="7"
        fill="#edf3f8"
        stroke="#d9e3eb"
        strokeWidth="1"
      />
      <path
        d="M10 61 C10 58 12 57 15 57 H25 C28 57 30 58 30 61 V62.5 C30 63.7 29 64.5 27.5 64.5 H12.5 C11 64.5 10 63.7 10 62.5 Z"
        fill="#2b3c4d"
        opacity="0.80"
      />
      <rect
        x="1"
        y="22"
        width="4.5"
        height="8"
        rx="2"
        fill="#eef3f8"
        stroke="#b9c6d2"
        strokeWidth="0.8"
      />
      <rect
        x="34.5"
        y="22"
        width="4.5"
        height="8"
        rx="2"
        fill="#eef3f8"
        stroke="#b9c6d2"
        strokeWidth="0.8"
      />
      <circle cx="20" cy="46" r="3" fill="#1a6dff" opacity="0.82" />
    </>
  ),
  suv: (
    <>
      <rect
        x="2.5"
        y="3"
        width="35"
        height="66"
        rx="12"
        fill="#f4f7fa"
        stroke="#adbcc9"
        strokeWidth="1.6"
      />
      <rect
        x="6.5"
        y="8.5"
        width="27"
        height="8"
        rx="4"
        fill="#31404f"
        opacity="0.9"
      />
      <rect
        x="6.5"
        y="22"
        width="27"
        height="11"
        rx="5"
        fill="#2d3d4c"
        opacity="0.86"
      />
      <rect
        x="6.5"
        y="40"
        width="27"
        height="16"
        rx="6"
        fill="#e9f0f6"
        stroke="#ccd8e2"
        strokeWidth="0.9"
      />
      <rect
        x="6.5"
        y="61"
        width="27"
        height="6"
        rx="3"
        fill="#31404f"
        opacity="0.82"
      />
      <path
        d="M0 20 H5 M0 25 H5 M35 20 H40 M35 25 H40"
        stroke="#dce5ec"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <rect x="16.5" y="43" width="7" height="10" rx="2.5" fill="#1a6dff" opacity="0.78" />
    </>
  ),
  camper: (
    <>
      <rect
        x="1"
        y="2"
        width="38"
        height="68"
        rx="11"
        fill="#f6f8fa"
        stroke="#a8b7c5"
        strokeWidth="1.6"
      />
      <rect
        x="4.5"
        y="6"
        width="31"
        height="10"
        rx="5"
        fill="#32414f"
        opacity="0.9"
      />
      <path
        d="M6 22 H34 M6 30 H34"
        stroke="#e5edf3"
        strokeWidth="2"
      />
      <rect
        x="5"
        y="36"
        width="30"
        height="16"
        rx="4"
        fill="#eaf1f7"
        stroke="#ccd9e3"
        strokeWidth="0.8"
      />
      <rect
        x="9.5"
        y="39"
        width="8"
        height="10"
        rx="2"
        fill="#1a6dff"
        opacity="0.74"
      />
      <rect
        x="22"
        y="39"
        width="9"
        height="10"
        rx="2"
        fill="#cfd9e3"
      />
      <rect
        x="4.5"
        y="57"
        width="31"
        height="9"
        rx="4"
        fill="#32414f"
        opacity="0.8"
      />
      <circle cx="10" cy="61.5" r="2" fill="#dfe7ee" />
      <circle cx="30" cy="61.5" r="2" fill="#dfe7ee" />
    </>
  ),
  motorcycle: (
    <>
      <ellipse
        cx="20"
        cy="9"
        rx="6"
        ry="8"
        fill="#33414e"
      />
      <ellipse
        cx="20"
        cy="63"
        rx="7"
        ry="8.5"
        fill="#2b3945"
      />
      <path
        d="M11 20 C15 26 25 26 29 20"
        fill="none"
        stroke="#d8e1e9"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <rect
        x="13"
        y="31"
        width="14"
        height="13"
        rx="5"
        fill="#1a6dff"
      />
      <rect
        x="12"
        y="45"
        width="16"
        height="11"
        rx="5"
        fill="#e8eef4"
      />
      <path
        d="M20 21 V31 M20 56 V64"
        stroke="#c9d4de"
        strokeWidth="2"
      />
      <circle cx="20" cy="39" r="2.5" fill="#ffffff" opacity="0.72" />
    </>
  ),
  bicycle: (
    <>
      <ellipse
        cx="20"
        cy="9"
        rx="5"
        ry="7.5"
        fill="none"
        stroke="#dfe7ee"
        strokeWidth="3"
      />
      <ellipse
        cx="20"
        cy="63"
        rx="5.5"
        ry="8"
        fill="none"
        stroke="#dfe7ee"
        strokeWidth="3"
      />
      <path
        d="M20 16 V28 M20 44 V56 M13 23 H27 M13 51 H27"
        stroke="#1a6dff"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <rect
        x="14"
        y="30"
        width="12"
        height="12"
        rx="4"
        fill="#e8eef4"
        stroke="#1a6dff"
        strokeWidth="1.2"
      />
      <circle cx="20" cy="36" r="2" fill="#1a6dff" />
    </>
  ),
  hiker: (
    <>
      <circle
        cx="20"
        cy="19"
        r="7"
        fill="#f2d8b8"
        stroke="#c99f74"
        strokeWidth="1"
      />
      <path
        d="M8 35 C8 29 13 26 20 26 C27 26 32 29 32 35 V49 C32 54 28 56 20 56 C12 56 8 54 8 49 Z"
        fill="#274d6d"
      />
      <rect
        x="13"
        y="38"
        width="14"
        height="15"
        rx="5"
        fill="#1a6dff"
        opacity="0.72"
      />
      <path
        d="M9 56 C13 61 16 63 20 63 C24 63 27 61 31 56"
        fill="none"
        stroke="#20374b"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M6 23 H12 M28 23 H34"
        stroke="#c9d4de"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  ),
  boat: (
    <>
      <path
        d="M20 3 C30 12 35 26 35 43 C35 60 29 69 20 69 C11 69 5 60 5 43 C5 26 10 12 20 3 Z"
        fill="#f4f7fa"
        stroke="#a8b7c5"
        strokeWidth="1.6"
      />
      <path
        d="M20 11 C27 19 30 31 30 43 C30 56 26 63 20 63 C14 63 10 56 10 43 C10 31 13 19 20 11 Z"
        fill="#e7eef5"
      />
      <rect
        x="12"
        y="31"
        width="16"
        height="17"
        rx="6"
        fill="#1a6dff"
        opacity="0.74"
      />
      <rect
        x="15"
        y="20"
        width="10"
        height="7"
        rx="3"
        fill="#33424f"
      />
      <path
        d="M15 54 H25 M13 58 H27"
        stroke="#c9d5df"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </>
  ),
  plane: (
    <>
      <path
        d="M20 3 C23.5 8 25 16 25 25 L39 41 V50 L25 43 V57 L31 64 V68 L20 64 L9 68 V64 L15 57 V43 L1 50 V41 L15 25 C15 16 16.5 8 20 3 Z"
        fill="#f5f8fb"
        stroke="#9fadb9"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M20 10 C22 15 22.6 23 22.6 32 V48 H17.4 V32 C17.4 23 18 15 20 10 Z"
        fill="#1a6dff"
        opacity="0.66"
      />
      <path
        d="M7 45 L14 42 M33 45 L26 42"
        stroke="#d8e1e9"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="20" cy="16" r="2.4" fill="#ffffff" opacity="0.85" />
    </>
  ),
};

/** 选择器内的独立 SVG，卡片样式会统一约束尺寸。 */
export function VehicleGlyph({ icon, className }: VehicleGlyphProps) {
  return (
    <svg
      className={className ? `${glyphStyles.glyph} ${className}` : glyphStyles.glyph}
      viewBox="0 0 40 72"
      data-vehicle-icon={icon}
      aria-hidden="true"
    >
      {VEHICLE_ICON_SHAPES[icon]}
    </svg>
  );
}

type VehicleMarkerShapeProps = {
  icon: VehicleIcon;
  scaleFactor: number;
  glowColor?: string;
};

/** 路线 overlay 内的载体；外层已负责平移和按航向旋转。 */
export function VehicleMarkerShape({
  icon,
  scaleFactor,
  glowColor,
}: VehicleMarkerShapeProps) {
  const hasGlow = Boolean(glowColor) && glowColor !== 'rgba(255, 255, 255, 0.00)';

  return (
    <>
      {hasGlow ? (
        <circle
          r={19 * scaleFactor}
          fill={glowColor}
          style={{ filter: `blur(${7 * scaleFactor}px)` }}
        />
      ) : null}
      <svg
        x={-11 * scaleFactor}
        y={-19.5 * scaleFactor}
        width={22 * scaleFactor}
        height={39 * scaleFactor}
        viewBox="0 0 40 72"
        style={{ filter: 'drop-shadow(0 5px 9px rgba(15, 30, 45, 0.30))' }}
      >
        <g data-vehicle-icon={icon}>{VEHICLE_ICON_SHAPES[icon]}</g>
      </svg>
    </>
  );
}
