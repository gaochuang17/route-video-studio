import type { Feature, LineString } from 'geojson';

export type LngLat = [number, number];

export type LabelPlacement = 'left' | 'right' | 'top' | 'bottom';

export type LabelStyle = 'bubble' | 'plate' | 'minimal' | 'numbered';

/** 标签尺寸都按 1080 宽度画布定义，渲染时再乘 routeScaleFactor。 */
export type LabelAppearance = {
  fontFamily: string;
  fontWeight: number;
  fontSize: number;
  letterSpacing: number;
  fill: string;
  fillOpacity: number;
  stroke: {
    enabled: boolean;
    width: number;
    color: string;
    opacity: number;
  };
  shadow: {
    mode: 'none' | 'drop' | 'glow';
    offsetX: number;
    offsetY: number;
    blur: number;
    color: string;
    opacity: number;
  };
  plate: {
    enabled: boolean;
    fill: string;
    opacity: number;
    borderWidth: number;
    borderColor: string;
    radius: number;
    paddingX: number;
    paddingY: number;
    blur: number;
  };
  tail: {
    enabled: boolean;
    length: number;
    thickness: number;
    color: string;
    opacity: number;
  };
  badge: {
    enabled: boolean;
    fill: string;
    text: string;
    border: string;
    radius: number;
    size: number;
    gap: number;
  };
};

export type ResolvedLabelAppearance = Required<LabelAppearance>;

export type MarkerStyle = 'dot' | 'number' | 'pin' | 'flag' | 'landmark';

/** 移动图标只决定路线上的行进主体；none 表示只播放路线，不渲染载体。 */
export type VehicleIcon =
  | 'none'
  | 'dot'
  | 'car'
  | 'suv'
  | 'camper'
  | 'motorcycle'
  | 'bicycle'
  | 'hiker'
  | 'boat'
  | 'plane';

export type QuickPreset =
  | 'classic'
  | 'documentary'
  | 'night'
  | 'minimal'
  | 'journal';

export type BasemapApiKeyProvider = 'maptiler' | 'stadia' | 'mapbox' | 'thunderforest';

export type BasemapApiKeys = Partial<Record<BasemapApiKeyProvider, string>>;

/**
 * 底图源决定地图内容本身（卫星 / 矢量 / 地形等）。
 * 商业源通过 provider 元数据关联本机保存的 API key。
 */
export type BasemapSource =
  // 卫星影像
  | 'esri-imagery'
  // 地形地貌
  | 'esri-relief'
  | 'esri-terrain'
  | 'esri-physical'
  | 'opentopomap'
  // 矢量街道
  | 'openfreemap-liberty'
  | 'openfreemap-positron'
  | 'openfreemap-dark'
  | 'openfreemap-bright'
  | 'versatiles-colorful'
  | 'versatiles-eclipse'
  | 'versatiles-graybeard'
  | 'versatiles-neutrino'
  // 栅格街道
  | 'osm-standard'
  | 'wikimedia'
  | 'carto-positron'
  | 'carto-dark'
  | 'carto-voyager'
  | 'esri-street'
  | 'esri-light-gray'
  | 'esri-dark-gray'
  // 特色风格
  | 'cyclosm'
  | 'hot-osm'
  | 'esri-ocean'
  | 'esri-natgeo'
  // 需要 API key 的商业源
  | 'maptiler-satellite'
  | 'maptiler-basic'
  | 'maptiler-streets'
  | 'maptiler-topo'
  | 'stadia-satellite'
  | 'stadia-alidade'
  | 'stadia-alidade-dark'
  | 'stadia-outdoors'
  | 'stadia-osm-bright'
  | 'mapbox-satellite'
  | 'mapbox-satellite-streets'
  | 'mapbox-streets'
  | 'mapbox-outdoors'
  | 'mapbox-dark'
  | 'thunderforest-outdoors'
  | 'thunderforest-landscape'
  | 'thunderforest-transport-dark'
  | 'thunderforest-neighbourhood';

/** 氛围滤镜在任意底图之上叠加调色，只影响观感不改变路线数据。 */
export type Atmosphere = 'original' | 'cool' | 'night' | 'paper' | 'slate';

/** 视角模式独立于底图；3D 档位由 pitch 与 AWS 高程渲染驱动。 */
export type ViewMode = 'flat' | 'overhead' | 'side';

/** 镜头模式只决定预览相机如何运动，不改变底图、视角和路线样式。 */
export type CameraMode = 'overview' | 'follow' | 'cinematic';

export type RouteShapeMode = 'navigation' | 'simplified';

export type RouteSimplificationStrength = 'light' | 'standard' | 'high';

export type RouteLineStyle = 'solid' | 'dashed' | 'dotted';
export type RouteColorMode = 'solid' | 'gradient' | 'comet';

/** 路线尺寸按 1080 宽度画布定义，渲染时统一乘 routeScaleFactor。 */
export type RouteAppearance = {
  planned: {
    enabled: boolean;
    lineStyle: RouteLineStyle;
    color: string;
    width: number;
    opacity: number;
    roundCap: boolean;
    dashLength: number;
    gapLength: number;
  };
  traveled: {
    enabled: boolean;
    colorMode: RouteColorMode;
    color: string;
    tailColor: string;
    width: number;
    opacity: number;
    lineStyle: RouteLineStyle;
    dashLength: number;
    gapLength: number;
    roundCap: boolean;
  };
  effects: {
    glowEnabled: boolean;
    glowColor: string;
    glowWidth: number;
    glowBlur: number;
    glowOpacity: number;
    edgeEnabled: boolean;
    edgeColor: string;
    edgeWidth: number;
    edgeOpacity: number;
    vehicleGlow: number;
  };
};

export type ResolvedRouteAppearance = Required<RouteAppearance>;

/** 精修面板只记录被修改的字段；未出现的字段继续继承当前路线预设。 */
export type RouteAppearanceOverride = {
  planned?: Partial<RouteAppearance['planned']>;
  traveled?: Partial<RouteAppearance['traveled']>;
  effects?: Partial<RouteAppearance['effects']>;
};

export type Place = {
  id: string;
  name: string;
  lngLat: LngLat;
  labelPlacement?: LabelPlacement;
  labelAppearance?: Partial<LabelAppearance>;
  markerStyle?: MarkerStyle;
  pauseSeconds?: number;
};

export type RouteState = {
  status: 'idle' | 'loading' | 'ready';
  geometry?: LngLat[];
  distanceKm?: number;
  warning?: string;
};

export type RouteLine = Feature<LineString>;

export type AspectRatio = '16:9' | '9:16' | '1:1' | '4:5' | '21:9';

export type ResolutionTier = '720p' | '1080p' | '2k' | '4k';
