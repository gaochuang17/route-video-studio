import type { MarkerStyle } from '../types';

export type MarkerStyleOption = {
  id: MarkerStyle;
  name: string;
};

/** 视频里的标记只保留少量形状，避免地图画面变成图标墙。 */
export const MARKER_STYLE_OPTIONS: MarkerStyleOption[] = [
  { id: 'dot', name: '圆点' },
  { id: 'number', name: '序号' },
  { id: 'pin', name: '图钉' },
  { id: 'flag', name: '旗帜' },
  { id: 'landmark', name: '地标' },
];

export const DEFAULT_MARKER_STYLE: MarkerStyle = 'dot';

export function getMarkerStyleName(style: MarkerStyle) {
  return MARKER_STYLE_OPTIONS.find((option) => option.id === style)?.name ?? '';
}

type StopMarkerProps = {
  style: MarkerStyle;
  number?: number;
  size: number;
};

/**
 * 所有站点标记共用 24x24 设计网格和黑色描边。
 * 视频预览只缩放 SVG 尺寸，不改变形状比例和锚点规则。
 */
export function StopMarkerShape({
  style,
  number = 1,
  size,
}: StopMarkerProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      style={{
        display: 'block',
        filter: 'drop-shadow(0 3px 8px rgba(22, 38, 16, 0.28))',
      }}
    >
      {style === 'dot' ? (
        <>
          <circle
            cx="12"
            cy="12"
            r="7.2"
            fill="rgba(255, 255, 255, 0.96)"
            stroke="#000000"
            strokeWidth="3.2"
          />
          <circle cx="12" cy="12" r="2.9" fill="#000000" />
        </>
      ) : null}

      {style === 'number' ? (
        <>
          <circle
            cx="12"
            cy="12"
            r="9.4"
            fill="rgba(255, 255, 255, 0.96)"
            stroke="#000000"
            strokeWidth="2.2"
          />
          <text
            x="12"
            y="16.2"
            textAnchor="middle"
            fontFamily="Helvetica Neue, PingFang SC, sans-serif"
            fontSize="11.5"
            fontWeight="700"
            fill="#000000"
          >
            {number}
          </text>
        </>
      ) : null}

      {style === 'pin' ? (
        <>
          <path
            d="M12 2.4c-4.6 0-8.3 3.7-8.3 8.2 0 5.4 6.4 10.6 7.9 11.8.24.2.58.2.82 0 1.5-1.2 7.9-6.4 7.9-11.8 0-4.5-3.7-8.2-8.3-8.2Z"
            fill="rgba(255, 255, 255, 0.96)"
            stroke="#000000"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="10.7" r="3" fill="#000000" />
        </>
      ) : null}

      {style === 'flag' ? (
        <>
          <path
            d="M7 2.8v18.4"
            stroke="#000000"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M7 4.4h10.2v7.8H7Z"
            fill="rgba(255, 255, 255, 0.96)"
            stroke="#000000"
            strokeWidth="2"
            strokeLinejoin="round"
          />
        </>
      ) : null}

      {style === 'landmark' ? (
        <>
          <circle
            cx="12"
            cy="12"
            r="9.4"
            fill="rgba(255, 255, 255, 0.96)"
            stroke="#000000"
            strokeWidth="2.2"
          />
          <path
            d="M12 5.7 13.9 9.6l4.3.6-3.1 3 .7 4.2-3.8-2-3.8 2 .7-4.2-3.1-3 4.3-.6Z"
            fill="#000000"
          />
        </>
      ) : null}
    </svg>
  );
}
