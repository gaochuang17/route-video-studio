import type { MarkerStyle } from '../../../types';

export type RouteMarkerGeometry = {
  width: number;
  height: number;
  transform: string;
};

/**
 * 非圆点标记沿用 SVG 设计网格；锚点必须是实际落地点，
 * 图钉按针尖定位，旗帜按旗杆底部定位。
 */
export const getRouteMarkerGeometry = (
  style: MarkerStyle,
  scaleFactor: number,
): RouteMarkerGeometry => {
  const squareSize = 20.5 * scaleFactor;

  if (style === 'number' || style === 'landmark') {
    return {
      width: squareSize,
      height: squareSize,
      transform: 'translate(-50%, -50%)',
    };
  }

  if (style === 'pin') {
    return {
      width: squareSize,
      height: squareSize,
      transform: 'translate(-50%, -93.8%)',
    };
  }

  if (style === 'flag') {
    return {
      width: squareSize,
      height: squareSize,
      transform: 'translate(-29.2%, -88.4%)',
    };
  }

  return {
    width: 16 * scaleFactor,
    height: 16 * scaleFactor,
    transform: 'translate(-50%, -50%)',
  };
};
