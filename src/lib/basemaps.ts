import type {
  BasemapApiKeyProvider,
  BasemapApiKeys,
  BasemapSource,
} from '../types';

export type BasemapCategory =
  | 'satellite'
  | 'terrain'
  | 'vector-street'
  | 'raster-street'
  | 'specialty';

export type BasemapSourceOption = {
  id: BasemapSource;
  name: string;
  category: BasemapCategory;
  description: string;
  /** 各服务的有效最大缩放；批次 2 接入瓦片时用于限制地图 maxZoom。 */
  maxZoom: number;
  /** 是否自带地名标注；矢量源在批次 3 提供“显示底图标注”开关。 */
  hasNativeLabels: boolean;
  attribution: string;
  /** 付费底图只解锁对应 provider；免费源保持 null。 */
  apiKeyProvider: BasemapApiKeyProvider | null;
};

export const BASEMAP_CATEGORY_NAMES: Record<BasemapCategory, string> = {
  satellite: '卫星影像',
  terrain: '地形地貌',
  'vector-street': '矢量街道',
  'raster-street': '栅格街道',
  specialty: '特色风格',
};

export const API_KEY_PROVIDERS: Array<{
  id: BasemapApiKeyProvider;
  name: string;
  description: string;
  placeholder: string;
  helpUrl: string;
}> = [
  {
    id: 'maptiler',
    name: 'MapTiler',
    description: '矢量街道、地形和卫星样式。',
    placeholder: 'MapTiler API key',
    helpUrl: 'https://cloud.maptiler.com/maps/',
  },
  {
    id: 'stadia',
    name: 'Stadia Maps',
    description: 'Alidade、Outdoors 和卫星瓦片。',
    placeholder: 'Stadia Maps API key',
    helpUrl: 'https://client.stadiamaps.com/api-keys/',
  },
  {
    id: 'mapbox',
    name: 'Mapbox',
    description: '官方 Streets、Outdoors、Dark 和卫星样式。',
    placeholder: 'Mapbox public access token',
    helpUrl: 'https://console.mapbox.com/account/access-tokens/',
  },
  {
    id: 'thunderforest',
    name: 'Thunderforest',
    description: 'Outdoors、Landscape 等栅格专题图。',
    placeholder: 'Thunderforest API key',
    helpUrl: 'https://data.thunderforest.com/manage-api-keys',
  },
];

const OSM_ATTRIBUTION = '© OpenStreetMap contributors';
const ESRI_ATTRIBUTION = 'Esri, Maxar, Earthstar Geographics';

export const BASEMAP_SOURCE_OPTIONS: BasemapSourceOption[] = [
  // 卫星影像
  {
    id: 'esri-imagery',
    name: 'Esri 卫星影像',
    category: 'satellite',
    description: '全球卫星影像，画面质感最强。',
    maxZoom: 19,
    hasNativeLabels: false,
    attribution: ESRI_ATTRIBUTION,
    apiKeyProvider: null,
  },

  // 地形地貌
  {
    id: 'esri-relief',
    name: 'Esri 山体阴影',
    category: 'terrain',
    description: '山体阴影地形，长途路线有地势感。',
    maxZoom: 13,
    hasNativeLabels: false,
    attribution: ESRI_ATTRIBUTION,
    apiKeyProvider: null,
  },
  {
    id: 'esri-terrain',
    name: 'Esri 地形底图',
    category: 'terrain',
    description: '柔和地貌底色，适合叠加主题数据。',
    maxZoom: 13,
    hasNativeLabels: false,
    attribution: ESRI_ATTRIBUTION,
    apiKeyProvider: null,
  },
  {
    id: 'esri-physical',
    name: 'Esri 自然地理',
    category: 'terrain',
    description: '自然地理实体图，只适合大尺度路线。',
    maxZoom: 8,
    hasNativeLabels: false,
    attribution: ESRI_ATTRIBUTION,
    apiKeyProvider: null,
  },
  {
    id: 'opentopomap',
    name: 'OpenTopoMap',
    category: 'terrain',
    description: '等高线地形图，徒步和山地路线首选。',
    maxZoom: 17,
    hasNativeLabels: true,
    attribution: `© OpenTopoMap (CC-BY-SA) | ${OSM_ATTRIBUTION}`,
    apiKeyProvider: null,
  },

  // 矢量街道
  {
    id: 'openfreemap-liberty',
    name: 'OpenFreeMap Liberty',
    category: 'vector-street',
    description: '开源矢量街道图，细节丰富。',
    maxZoom: 14,
    hasNativeLabels: true,
    attribution: `OpenFreeMap | ${OSM_ATTRIBUTION}`,
    apiKeyProvider: null,
  },
  {
    id: 'openfreemap-positron',
    name: 'OpenFreeMap Positron',
    category: 'vector-street',
    description: '浅灰极简矢量地图，信息图首选。',
    maxZoom: 14,
    hasNativeLabels: true,
    attribution: `OpenFreeMap | ${OSM_ATTRIBUTION}`,
    apiKeyProvider: null,
  },
  {
    id: 'openfreemap-dark',
    name: 'OpenFreeMap Dark',
    category: 'vector-street',
    description: '深色矢量地图，适合夜间光轨。',
    maxZoom: 14,
    hasNativeLabels: true,
    attribution: `OpenFreeMap | ${OSM_ATTRIBUTION}`,
    apiKeyProvider: null,
  },
  {
    id: 'openfreemap-bright',
    name: 'OpenFreeMap Bright',
    category: 'vector-street',
    description: '明快矢量街道图。',
    maxZoom: 14,
    hasNativeLabels: true,
    attribution: `OpenFreeMap | ${OSM_ATTRIBUTION}`,
    apiKeyProvider: null,
  },
  {
    id: 'versatiles-colorful',
    name: 'VersaTiles Colorful',
    category: 'vector-street',
    description: '彩色矢量风格，画面活泼。',
    maxZoom: 14,
    hasNativeLabels: true,
    attribution: `VersaTiles | ${OSM_ATTRIBUTION}`,
    apiKeyProvider: null,
  },
  {
    id: 'versatiles-eclipse',
    name: 'VersaTiles Eclipse',
    category: 'vector-street',
    description: '深色矢量风格。',
    maxZoom: 14,
    hasNativeLabels: true,
    attribution: `VersaTiles | ${OSM_ATTRIBUTION}`,
    apiKeyProvider: null,
  },
  {
    id: 'versatiles-graybeard',
    name: 'VersaTiles Graybeard',
    category: 'vector-street',
    description: '冷静克制的矢量风格。',
    maxZoom: 14,
    hasNativeLabels: true,
    attribution: `VersaTiles | ${OSM_ATTRIBUTION}`,
    apiKeyProvider: null,
  },
  {
    id: 'versatiles-neutrino',
    name: 'VersaTiles Neutrino',
    category: 'vector-street',
    description: '中性矢量地图，适合制图表达。',
    maxZoom: 14,
    hasNativeLabels: true,
    attribution: `VersaTiles | ${OSM_ATTRIBUTION}`,
    apiKeyProvider: null,
  },

  // 栅格街道
  {
    id: 'osm-standard',
    name: 'OSM 标准地图',
    category: 'raster-street',
    description: 'OpenStreetMap 标准街道图。',
    maxZoom: 19,
    hasNativeLabels: true,
    attribution: OSM_ATTRIBUTION,
    apiKeyProvider: null,
  },
  {
    id: 'wikimedia',
    name: 'Wikimedia 地图',
    category: 'raster-street',
    description: '简洁街道图，标注克制。',
    maxZoom: 18,
    hasNativeLabels: true,
    attribution: `Wikimedia Maps | ${OSM_ATTRIBUTION}`,
    apiKeyProvider: null,
  },
  {
    id: 'carto-positron',
    name: 'CARTO Positron',
    category: 'raster-street',
    description: '浅灰极简栅格地图。',
    maxZoom: 18,
    hasNativeLabels: true,
    attribution: `© CARTO | ${OSM_ATTRIBUTION}`,
    apiKeyProvider: null,
  },
  {
    id: 'carto-dark',
    name: 'CARTO Dark Matter',
    category: 'raster-street',
    description: '深色栅格地图，夜间路线可用。',
    maxZoom: 18,
    hasNativeLabels: true,
    attribution: `© CARTO | ${OSM_ATTRIBUTION}`,
    apiKeyProvider: null,
  },
  {
    id: 'carto-voyager',
    name: 'CARTO Voyager',
    category: 'raster-street',
    description: '柔和彩色栅格地图，比标准 OSM 更精致。',
    maxZoom: 18,
    hasNativeLabels: true,
    attribution: `© CARTO | ${OSM_ATTRIBUTION}`,
    apiKeyProvider: null,
  },
  {
    id: 'esri-street',
    name: 'Esri 街道地图',
    category: 'raster-street',
    description: 'Esri 标准街道图。',
    maxZoom: 19,
    hasNativeLabels: true,
    attribution: ESRI_ATTRIBUTION,
    apiKeyProvider: null,
  },
  {
    id: 'esri-light-gray',
    name: 'Esri 浅灰底图',
    category: 'raster-street',
    description: '浅灰底图，突出路线数据。',
    maxZoom: 16,
    hasNativeLabels: true,
    attribution: ESRI_ATTRIBUTION,
    apiKeyProvider: null,
  },
  {
    id: 'esri-dark-gray',
    name: 'Esri 深灰底图',
    category: 'raster-street',
    description: '深灰底图，适合暗色画面。',
    maxZoom: 16,
    hasNativeLabels: true,
    attribution: ESRI_ATTRIBUTION,
    apiKeyProvider: null,
  },

  // 特色风格
  {
    id: 'cyclosm',
    name: 'CyclOSM',
    category: 'specialty',
    description: '骑行导向地图，户外感强。',
    maxZoom: 20,
    hasNativeLabels: true,
    attribution: `CyclOSM | ${OSM_ATTRIBUTION}`,
    apiKeyProvider: null,
  },
  {
    id: 'hot-osm',
    name: 'HOT OSM',
    category: 'specialty',
    description: '人道主义制图风格，高对比标注。',
    maxZoom: 19,
    hasNativeLabels: true,
    attribution: `HOT OSM | ${OSM_ATTRIBUTION}`,
    apiKeyProvider: null,
  },
  {
    id: 'esri-ocean',
    name: 'Esri 海洋底图',
    category: 'specialty',
    description: '海洋底图，海岸路线专用。',
    maxZoom: 13,
    hasNativeLabels: true,
    attribution: ESRI_ATTRIBUTION,
    apiKeyProvider: null,
  },
  {
    id: 'esri-natgeo',
    name: 'Esri 国家地理',
    category: 'specialty',
    description: '国家地理风格地图。',
    maxZoom: 16,
    hasNativeLabels: true,
    attribution: ESRI_ATTRIBUTION,
    apiKeyProvider: null,
  },

  // MapTiler
  {
    id: 'maptiler-satellite',
    name: 'MapTiler 卫星影像',
    category: 'satellite',
    description: '商用卫星影像，适合高清开场画面。',
    maxZoom: 22,
    hasNativeLabels: false,
    attribution: '© MapTiler | © OpenStreetMap contributors',
    apiKeyProvider: 'maptiler',
  },
  {
    id: 'maptiler-basic',
    name: 'MapTiler Basic',
    category: 'vector-street',
    description: '轻量通用矢量地图。',
    maxZoom: 22,
    hasNativeLabels: true,
    attribution: '© MapTiler | © OpenStreetMap contributors',
    apiKeyProvider: 'maptiler',
  },
  {
    id: 'maptiler-streets',
    name: 'MapTiler Streets',
    category: 'vector-street',
    description: '导航细节完整，适合城市路线。',
    maxZoom: 22,
    hasNativeLabels: true,
    attribution: '© MapTiler | © OpenStreetMap contributors',
    apiKeyProvider: 'maptiler',
  },
  {
    id: 'maptiler-topo',
    name: 'MapTiler Topo',
    category: 'terrain',
    description: '地形细节突出，适合山地和徒步。',
    maxZoom: 22,
    hasNativeLabels: true,
    attribution: '© MapTiler | © OpenStreetMap contributors',
    apiKeyProvider: 'maptiler',
  },

  // Stadia Maps
  {
    id: 'stadia-satellite',
    name: 'Stadia 卫星影像',
    category: 'satellite',
    description: '高分辨率卫星瓦片。',
    maxZoom: 19,
    hasNativeLabels: false,
    attribution: '© Stadia Maps | © OpenStreetMap contributors',
    apiKeyProvider: 'stadia',
  },
  {
    id: 'stadia-alidade',
    name: 'Stadia Alidade Smooth',
    category: 'vector-street',
    description: '极简低噪矢量底图。',
    maxZoom: 22,
    hasNativeLabels: true,
    attribution: '© Stadia Maps | © OpenStreetMap contributors',
    apiKeyProvider: 'stadia',
  },
  {
    id: 'stadia-alidade-dark',
    name: 'Stadia Alidade Dark',
    category: 'vector-street',
    description: '深色低噪矢量底图。',
    maxZoom: 22,
    hasNativeLabels: true,
    attribution: '© Stadia Maps | © OpenStreetMap contributors',
    apiKeyProvider: 'stadia',
  },
  {
    id: 'stadia-outdoors',
    name: 'Stadia Outdoors',
    category: 'terrain',
    description: '户外地形与步道信息。',
    maxZoom: 22,
    hasNativeLabels: true,
    attribution: '© Stadia Maps | © OpenStreetMap contributors',
    apiKeyProvider: 'stadia',
  },
  {
    id: 'stadia-osm-bright',
    name: 'Stadia OSM Bright',
    category: 'vector-street',
    description: '标准街道观感，信息完整。',
    maxZoom: 22,
    hasNativeLabels: true,
    attribution: '© Stadia Maps | © OpenStreetMap contributors',
    apiKeyProvider: 'stadia',
  },

  // Mapbox
  {
    id: 'mapbox-satellite',
    name: 'Mapbox Satellite',
    category: 'satellite',
    description: '商用卫星影像。',
    maxZoom: 22,
    hasNativeLabels: false,
    attribution: '© Mapbox | © OpenStreetMap contributors',
    apiKeyProvider: 'mapbox',
  },
  {
    id: 'mapbox-satellite-streets',
    name: 'Mapbox Satellite Streets',
    category: 'satellite',
    description: '卫星影像叠加街道标注。',
    maxZoom: 22,
    hasNativeLabels: true,
    attribution: '© Mapbox | © OpenStreetMap contributors',
    apiKeyProvider: 'mapbox',
  },
  {
    id: 'mapbox-streets',
    name: 'Mapbox Streets',
    category: 'vector-street',
    description: '官方导航街道样式。',
    maxZoom: 22,
    hasNativeLabels: true,
    attribution: '© Mapbox | © OpenStreetMap contributors',
    apiKeyProvider: 'mapbox',
  },
  {
    id: 'mapbox-outdoors',
    name: 'Mapbox Outdoors',
    category: 'terrain',
    description: '官方户外地形样式。',
    maxZoom: 22,
    hasNativeLabels: true,
    attribution: '© Mapbox | © OpenStreetMap contributors',
    apiKeyProvider: 'mapbox',
  },
  {
    id: 'mapbox-dark',
    name: 'Mapbox Dark',
    category: 'vector-street',
    description: '官方深色数据可视化底图。',
    maxZoom: 22,
    hasNativeLabels: true,
    attribution: '© Mapbox | © OpenStreetMap contributors',
    apiKeyProvider: 'mapbox',
  },

  // Thunderforest
  {
    id: 'thunderforest-outdoors',
    name: 'Thunderforest Outdoors',
    category: 'terrain',
    description: '户外路线和地形主题。',
    maxZoom: 22,
    hasNativeLabels: true,
    attribution: '© Thunderforest | © OpenStreetMap contributors',
    apiKeyProvider: 'thunderforest',
  },
  {
    id: 'thunderforest-landscape',
    name: 'Thunderforest Landscape',
    category: 'terrain',
    description: '地貌渲染较强的户外底图。',
    maxZoom: 22,
    hasNativeLabels: true,
    attribution: '© Thunderforest | © OpenStreetMap contributors',
    apiKeyProvider: 'thunderforest',
  },
  {
    id: 'thunderforest-transport-dark',
    name: 'Thunderforest Transport Dark',
    category: 'raster-street',
    description: '深色交通专题底图。',
    maxZoom: 22,
    hasNativeLabels: true,
    attribution: '© Thunderforest | © OpenStreetMap contributors',
    apiKeyProvider: 'thunderforest',
  },
  {
    id: 'thunderforest-neighbourhood',
    name: 'Thunderforest Neighbourhood',
    category: 'raster-street',
    description: '社区尺度街道细节。',
    maxZoom: 22,
    hasNativeLabels: true,
    attribution: '© Thunderforest | © OpenStreetMap contributors',
    apiKeyProvider: 'thunderforest',
  },
];

export const DEFAULT_BASEMAP_SOURCE: BasemapSource = 'esri-imagery';

export function getBasemapSourceName(source: BasemapSource) {
  return (
    BASEMAP_SOURCE_OPTIONS.find((option) => option.id === source)?.name ?? ''
  );
}

export function getApiKeyProvider(source: BasemapSource) {
  return (
    BASEMAP_SOURCE_OPTIONS.find((option) => option.id === source)
      ?.apiKeyProvider ?? null
  );
}

export function isBasemapLocked(source: BasemapSource, apiKeys: BasemapApiKeys) {
  const provider = getApiKeyProvider(source);

  return Boolean(provider && !apiKeys[provider]?.trim());
}
