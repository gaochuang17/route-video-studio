import type {
  RouteAppearance,
  ResolvedRouteAppearance,
  RouteAppearanceOverride,
  RouteColorMode,
  RouteLineStyle,
} from '../types';

export type RouteLineStyleOption = {
  id: RouteLineStyle;
  name: string;
};

export type RouteColorModeOption = {
  id: RouteColorMode;
  name: string;
};

export const ROUTE_LINE_STYLE_OPTIONS: RouteLineStyleOption[] = [
  { id: 'solid', name: '实线' },
  { id: 'dashed', name: '虚线' },
  { id: 'dotted', name: '点线' },
];

export const ROUTE_COLOR_MODE_OPTIONS: RouteColorModeOption[] = [
  { id: 'solid', name: '纯色' },
  { id: 'gradient', name: '渐变' },
  { id: 'comet', name: '彗星尾' },
];

/** 默认路线完全等同“经典导航”：绿色虚线计划路加白色实线已行驶路。 */
export const DEFAULT_ROUTE_APPEARANCE: RouteAppearance = {
  planned: {
    enabled: true,
    lineStyle: 'dashed',
    color: '#09f43c',
    width: 5.2,
    opacity: 0.76,
    roundCap: true,
    dashLength: 10,
    gapLength: 11,
  },

  traveled: {
    enabled: true,
    colorMode: 'solid',
    color: '#ffffff',
    tailColor: '#ffffff',
    width: 4.6,
    opacity: 1,
    lineStyle: 'solid',
    dashLength: 10,
    gapLength: 10,
    roundCap: true,
  },

  effects: {
    glowEnabled: false,
    glowColor: '#ffffff',
    glowWidth: 14,
    glowBlur: 6,
    glowOpacity: 0,
    edgeEnabled: true,
    edgeColor: '#000000',
    edgeWidth: 6.4,
    edgeOpacity: 1,
    vehicleGlow: 0,
  },
};

export function resolveRouteAppearance(
  override?: RouteAppearanceOverride,
): ResolvedRouteAppearance {
  const base = DEFAULT_ROUTE_APPEARANCE;

  if (!override) {
    return base;
  }

  return {
    planned: { ...base.planned, ...override.planned },
    traveled: { ...base.traveled, ...override.traveled },
    effects: { ...base.effects, ...override.effects },
  };
}

/** 点线用很短的实段表达；虚线段值直接进入里程锚定虚线算法。 */
export function getRouteDashPattern(theme: ResolvedRouteAppearance['planned' | 'traveled']) {
  if (theme.lineStyle === 'solid') {
    return [] as number[];
  }

  return theme.lineStyle === 'dotted'
    ? [Math.max(0.4, theme.dashLength * 0.16), theme.gapLength]
    : [Math.max(0.8, theme.dashLength), Math.max(1, theme.gapLength)];
}

export function getRouteVehicleGlowColor(theme: ResolvedRouteAppearance) {
  const source = theme.effects.glowEnabled ? theme.effects.glowColor : theme.traveled.color;
  const match = source.match(/^#([0-9a-f]{6})$/i);

  if (!match) {
    return 'transparent';
  }

  const value = Number.parseInt(match[1], 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${
    theme.effects.vehicleGlow
  })`;
}

export function withRouteOpacity(color: string, opacity: number) {
  if (!/^#[0-9a-f]{6}$/i.test(color)) {
    return color;
  }

  const value = Number.parseInt(color.slice(1), 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${opacity})`;
}

export function interpolateRouteColor(
  start: string,
  end: string,
  ratio: number,
) {
  const parse = (color: string) => {
    if (!/^#[0-9a-f]{6}$/i.test(color)) {
      return [236, 228, 207];
    }

    const value = Number.parseInt(color.slice(1), 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  };
  const from = parse(start);
  const to = parse(end);
  const safeRatio = Math.min(1, Math.max(0, ratio));

  return `rgb(${from.map((channel, index) => {
    return Math.round(channel + (to[index] - channel) * safeRatio);
  }).join(' ')})`;
}
