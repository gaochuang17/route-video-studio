import type { Map as MaplibreMap, StyleSpecification } from 'maplibre-gl';
import type { RasterDEMSourceSpecification } from '@maplibre/maplibre-gl-style-spec';
import type { BasemapSource } from '../types';
import type { BasemapApiKeys } from '../types';
import type { ViewMode } from '../types';
import { BASEMAP_SOURCE_OPTIONS } from './basemaps';
import { getApiKeyProvider } from './basemaps';

export type ResolvedBasemap = {
  /** 栅格源使用样式对象；矢量源直接引用服务的样式 JSON 地址。 */
  style: StyleSpecification | string;
  /** 底图源决定缩放上限，避免放大到没有瓦片数据的级别。 */
  maxZoom: number;
  attribution: string;
};

type RasterTileConfig = {
  tiles: string[];
  tileSize: number;
  maxzoom: number;
};

/** AWS Terrarium 高程是免费公开源；只在 3D 视角激活，避免平面预览额外请求瓦片。 */
export const ROUTE_TERRAIN_SOURCE_ID = 'route-terrain-dem';
export const ROUTE_TERRAIN_ATTRIBUTION =
  'Terrain: AWS Open Data | Mapzen | OpenStreetMap';

type ViewModeRendering = {
  pitch: number;
  exaggeration: number;
};

const VIEW_MODE_RENDERING: Record<ViewMode, ViewModeRendering> = {
  flat: { pitch: 0, exaggeration: 0 },
  overhead: { pitch: 32, exaggeration: 0.8 },
  side: { pitch: 55, exaggeration: 1.2 },
};

/** 只允许最新一次地形指令触发重试，避免旧视角回调覆盖新选择。 */
const terrainCommands = new WeakMap<MaplibreMap, number>();

export function resolveViewModeRendering(viewMode: ViewMode) {
  return VIEW_MODE_RENDERING[viewMode];
}

function createTerrainSource(): RasterDEMSourceSpecification {
  return {
    type: 'raster-dem',
    tiles: [
      'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',
    ],
    tileSize: 256,
    maxzoom: 15,
    encoding: 'terrarium',
    attribution: ROUTE_TERRAIN_ATTRIBUTION,
  };
}

/**
 * setStyle 会清掉运行时 DEM 源，因此底图切换和视角切换后都要重新应用。
 * 平面模式同时移除源，保证不产生高程瓦片请求。
 */
export function applyRouteTerrain(
  map: MaplibreMap,
  viewMode: ViewMode,
): void {
  const rendering = resolveViewModeRendering(viewMode);
  const existingSource = map.getSource(ROUTE_TERRAIN_SOURCE_ID);
  const shouldRetry = viewMode !== 'flat' && !map.isStyleLoaded();

  const commandId = (terrainCommands.get(map) ?? 0) + 1;
  terrainCommands.set(map, commandId);

  if (shouldRetry) {
    window.setTimeout(() => {
      if (terrainCommands.get(map) === commandId) {
        applyRouteTerrain(map, viewMode);
      }
    }, 120);
  }

  try {
    if (viewMode === 'flat') {
      if (map.getTerrain()) {
        map.setTerrain(null);
      }

      if (existingSource) {
        map.removeSource(ROUTE_TERRAIN_SOURCE_ID);
      }

      return;
    }

    if (!existingSource) {
      map.addSource(ROUTE_TERRAIN_SOURCE_ID, createTerrainSource());
    }

    const currentTerrain = map.getTerrain();
    const currentExaggeration = currentTerrain?.exaggeration ?? 1;

    if (
      currentTerrain?.source === ROUTE_TERRAIN_SOURCE_ID &&
      Math.abs(currentExaggeration - rendering.exaggeration) < 0.001
    ) {
      return;
    }

    map.setTerrain({
      source: ROUTE_TERRAIN_SOURCE_ID,
      exaggeration: rendering.exaggeration,
    });
  } catch {
    map.once('idle', () => {
      if (terrainCommands.get(map) === commandId) {
        applyRouteTerrain(map, viewMode);
      }
    });
  }

}

function createRasterStyle(config: RasterTileConfig, attribution: string) {
  return {
    version: 8,
    sources: {
      basemap: {
        type: 'raster',
        tiles: config.tiles,
        tileSize: config.tileSize,
        maxzoom: config.maxzoom,
        attribution,
      },
    },
    layers: [
      {
        id: 'basemap-raster',
        type: 'raster',
        source: 'basemap',
        paint: {
          'raster-fade-duration': 0,
          'raster-resampling': 'linear',
        },
      },
    ],
  } satisfies StyleSpecification;
}

/**
 * 默认卫星观感是三层合成：影像打底，山影和道路低透明度叠加。
 * 用户从第一批次开始熟悉这个画面，切换底图时保留它作为卫星档的基准。
 */
const SATELLITE_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    satellite: {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 19,
      attribution: 'Esri',
    },
    terrain: {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 16,
      attribution: 'Esri',
    },
    roads: {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
      ],
      tileSize: 256,
      maxzoom: 16,
      attribution: 'Esri',
    },
  },
  layers: [
    {
      id: 'satellite-imagery',
      type: 'raster',
      source: 'satellite',
      paint: {
        'raster-fade-duration': 0,
        'raster-resampling': 'linear',
      },
    },
    {
      id: 'terrain-shade',
      type: 'raster',
      source: 'terrain',
      paint: {
        'raster-opacity': 0.12,
        'raster-fade-duration': 0,
        'raster-resampling': 'linear',
      },
    },
    {
      id: 'faint-road-network',
      type: 'raster',
      source: 'roads',
      paint: {
        'raster-opacity': 0.18,
        'raster-fade-duration': 0,
        'raster-resampling': 'linear',
      },
    },
  ],
};

const ESRI_BASE = 'https://server.arcgisonline.com/ArcGIS/rest/services';
const ESRI_ATTRIBUTION = 'Esri, Maxar, Earthstar Geographics';
const OSM_ATTRIBUTION = '© OpenStreetMap contributors';

const RASTER_STYLES: Partial<Record<BasemapSource, ResolvedBasemap>> = {
  'esri-imagery': {
    style: SATELLITE_STYLE,
    maxZoom: 19,
    attribution: ESRI_ATTRIBUTION,
  },
  'esri-relief': {
    style: createRasterStyle(
      {
        tiles: [
          `${ESRI_BASE}/World_Shaded_Relief/MapServer/tile/{z}/{y}/{x}`,
        ],
        tileSize: 256,
        maxzoom: 13,
      },
      ESRI_ATTRIBUTION,
    ),
    maxZoom: 13,
    attribution: ESRI_ATTRIBUTION,
  },
  'esri-terrain': {
    style: createRasterStyle(
      {
        tiles: [`${ESRI_BASE}/World_Terrain_Base/MapServer/tile/{z}/{y}/{x}`],
        tileSize: 256,
        maxzoom: 13,
      },
      ESRI_ATTRIBUTION,
    ),
    maxZoom: 13,
    attribution: ESRI_ATTRIBUTION,
  },
  'esri-physical': {
    style: createRasterStyle(
      {
        tiles: [`${ESRI_BASE}/World_Physical_Map/MapServer/tile/{z}/{y}/{x}`],
        tileSize: 256,
        maxzoom: 8,
      },
      ESRI_ATTRIBUTION,
    ),
    maxZoom: 8,
    attribution: ESRI_ATTRIBUTION,
  },
  'esri-street': {
    style: createRasterStyle(
      {
        tiles: [`${ESRI_BASE}/World_Street_Map/MapServer/tile/{z}/{y}/{x}`],
        tileSize: 256,
        maxzoom: 19,
      },
      ESRI_ATTRIBUTION,
    ),
    maxZoom: 19,
    attribution: ESRI_ATTRIBUTION,
  },
  'esri-light-gray': {
    style: createRasterStyle(
      {
        tiles: [
          `${ESRI_BASE}/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`,
        ],
        tileSize: 256,
        maxzoom: 16,
      },
      ESRI_ATTRIBUTION,
    ),
    maxZoom: 16,
    attribution: ESRI_ATTRIBUTION,
  },
  'esri-dark-gray': {
    style: createRasterStyle(
      {
        tiles: [
          `${ESRI_BASE}/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}`,
        ],
        tileSize: 256,
        maxzoom: 16,
      },
      ESRI_ATTRIBUTION,
    ),
    maxZoom: 16,
    attribution: ESRI_ATTRIBUTION,
  },
  'esri-ocean': {
    style: createRasterStyle(
      {
        tiles: [`${ESRI_BASE}/Ocean/World_Ocean_Base/MapServer/tile/{z}/{y}/{x}`],
        tileSize: 256,
        maxzoom: 13,
      },
      ESRI_ATTRIBUTION,
    ),
    maxZoom: 13,
    attribution: ESRI_ATTRIBUTION,
  },
  'esri-natgeo': {
    style: createRasterStyle(
      {
        tiles: [`${ESRI_BASE}/NatGeo_World_Map/MapServer/tile/{z}/{y}/{x}`],
        tileSize: 256,
        maxzoom: 16,
      },
      ESRI_ATTRIBUTION,
    ),
    maxZoom: 16,
    attribution: ESRI_ATTRIBUTION,
  },
  'osm-standard': {
    style: createRasterStyle(
      {
        tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
        tileSize: 256,
        maxzoom: 19,
      },
      OSM_ATTRIBUTION,
    ),
    maxZoom: 19,
    attribution: OSM_ATTRIBUTION,
  },
  wikimedia: {
    style: createRasterStyle(
      {
        tiles: ['https://maps.wikimedia.org/osm-intl/{z}/{x}/{y}.png'],
        tileSize: 256,
        maxzoom: 18,
      },
      `Wikimedia Maps | ${OSM_ATTRIBUTION}`,
    ),
    maxZoom: 18,
    attribution: `Wikimedia Maps | ${OSM_ATTRIBUTION}`,
  },
  opentopomap: {
    style: createRasterStyle(
      {
        tiles: [
          'https://a.tile.opentopomap.org/{z}/{x}/{y}.png',
          'https://b.tile.opentopomap.org/{z}/{x}/{y}.png',
          'https://c.tile.opentopomap.org/{z}/{x}/{y}.png',
        ],
        tileSize: 256,
        maxzoom: 17,
      },
      `© OpenTopoMap (CC-BY-SA) | ${OSM_ATTRIBUTION}`,
    ),
    maxZoom: 17,
    attribution: `© OpenTopoMap (CC-BY-SA) | ${OSM_ATTRIBUTION}`,
  },
  cyclosm: {
    style: createRasterStyle(
      {
        tiles: [
          'https://a.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png',
          'https://b.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png',
          'https://c.tile-cyclosm.openstreetmap.fr/cyclosm/{z}/{x}/{y}.png',
        ],
        tileSize: 256,
        maxzoom: 20,
      },
      `CyclOSM | ${OSM_ATTRIBUTION}`,
    ),
    maxZoom: 20,
    attribution: `CyclOSM | ${OSM_ATTRIBUTION}`,
  },
  'hot-osm': {
    style: createRasterStyle(
      {
        tiles: [
          'https://tile-a.openstreetmap.fr/hot/{z}/{x}/{y}.png',
          'https://tile-b.openstreetmap.fr/hot/{z}/{x}/{y}.png',
          'https://tile-c.openstreetmap.fr/hot/{z}/{x}/{y}.png',
        ],
        tileSize: 256,
        maxzoom: 19,
      },
      `HOT OSM | ${OSM_ATTRIBUTION}`,
    ),
    maxZoom: 19,
    attribution: `HOT OSM | ${OSM_ATTRIBUTION}`,
  },
};

const VECTOR_STYLE_URLS: Partial<Record<BasemapSource, string>> = {
  'openfreemap-liberty': 'https://tiles.openfreemap.org/styles/liberty',
  'openfreemap-positron': 'https://tiles.openfreemap.org/styles/positron',
  'openfreemap-dark': 'https://tiles.openfreemap.org/styles/dark',
  'openfreemap-bright': 'https://tiles.openfreemap.org/styles/bright',
  // CARTO 栅格瓦片已改为需授权返回水印图，这里改用其公开矢量样式。
  'carto-positron': 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
  'carto-dark': 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
  'carto-voyager': 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json',
  'versatiles-colorful': 'https://tiles.versatiles.org/styles/colorful/style.json',
  'versatiles-eclipse': 'https://tiles.versatiles.org/styles/eclipse/style.json',
  'versatiles-graybeard': 'https://tiles.versatiles.org/styles/graybeard/style.json',
  'versatiles-neutrino': 'https://tiles.versatiles.org/styles/neutrino/style.json',
};

type StyleFactory = (apiKey: string) => string;

const PREMIUM_VECTOR_STYLES: Partial<
  Record<BasemapSource, StyleFactory>
> = {
  'maptiler-satellite': (key) =>
    `https://api.maptiler.com/maps/satellite-v2/style.json?key=${encodeURIComponent(key)}`,
  'maptiler-basic': (key) =>
    `https://api.maptiler.com/maps/basic-v2/style.json?key=${encodeURIComponent(key)}`,
  'maptiler-streets': (key) =>
    `https://api.maptiler.com/maps/streets-v2/style.json?key=${encodeURIComponent(key)}`,
  'maptiler-topo': (key) =>
    `https://api.maptiler.com/maps/topo-v2/style.json?key=${encodeURIComponent(key)}`,
  'stadia-alidade': (key) =>
    `https://tiles.stadiamaps.com/styles/alidade_smooth.json?api_key=${encodeURIComponent(key)}`,
  'stadia-alidade-dark': (key) =>
    `https://tiles.stadiamaps.com/styles/alidade_smooth_dark.json?api_key=${encodeURIComponent(key)}`,
  'stadia-outdoors': (key) =>
    `https://tiles.stadiamaps.com/styles/outdoors.json?api_key=${encodeURIComponent(key)}`,
  'stadia-osm-bright': (key) =>
    `https://tiles.stadiamaps.com/styles/osm_bright.json?api_key=${encodeURIComponent(key)}`,
  'mapbox-satellite': (key) =>
    `https://api.mapbox.com/styles/v1/mapbox/satellite-v9?access_token=${encodeURIComponent(key)}`,
  'mapbox-satellite-streets': (key) =>
    `https://api.mapbox.com/styles/v1/mapbox/satellite-streets-v12?access_token=${encodeURIComponent(key)}`,
  'mapbox-streets': (key) =>
    `https://api.mapbox.com/styles/v1/mapbox/streets-v12?access_token=${encodeURIComponent(key)}`,
  'mapbox-outdoors': (key) =>
    `https://api.mapbox.com/styles/v1/mapbox/outdoors-v12?access_token=${encodeURIComponent(key)}`,
  'mapbox-dark': (key) =>
    `https://api.mapbox.com/styles/v1/mapbox/dark-v11?access_token=${encodeURIComponent(key)}`,
};

const PREMIUM_RASTER_STYLES: Partial<
  Record<BasemapSource, StyleFactory>
> = {
  'stadia-satellite': (key) =>
    `https://tiles.stadiamaps.com/tiles/satellite/{z}/{x}/{y}.jpg?api_key=${encodeURIComponent(key)}`,
  'thunderforest-outdoors': (key) =>
    `https://api.thunderforest.com/outdoors/{z}/{x}/{y}.png?apikey=${encodeURIComponent(key)}`,
  'thunderforest-landscape': (key) =>
    `https://api.thunderforest.com/landscape/{z}/{x}/{y}.png?apikey=${encodeURIComponent(key)}`,
  'thunderforest-transport-dark': (key) =>
    `https://api.thunderforest.com/transport-dark/{z}/{x}/{y}.png?apikey=${encodeURIComponent(key)}`,
  'thunderforest-neighbourhood': (key) =>
    `https://api.thunderforest.com/neighbourhood/{z}/{x}/{y}.png?apikey=${encodeURIComponent(key)}`,
};

const PREMIUM_RASTER_TILE_MAXZOOM: Partial<Record<BasemapSource, number>> = {
  'stadia-satellite': 19,
  'thunderforest-outdoors': 22,
  'thunderforest-landscape': 22,
  'thunderforest-transport-dark': 22,
  'thunderforest-neighbourhood': 22,
};

function getAttribution(source: BasemapSource) {
  return (
    BASEMAP_SOURCE_OPTIONS.find((option) => option.id === source)?.attribution ??
    ESRI_ATTRIBUTION
  );
}

export function resolveBasemapStyle(
  source: BasemapSource,
  apiKeys: BasemapApiKeys = {},
): ResolvedBasemap {
  const raster = RASTER_STYLES[source];

  if (raster) {
    return raster;
  }

  const vectorUrl = VECTOR_STYLE_URLS[source];

  if (vectorUrl) {
    // 矢量瓦片按几何渲染，深层缩放不会像素化，所以放宽到引擎上限。
    return { style: vectorUrl, maxZoom: 22, attribution: getAttribution(source) };
  }

  const premiumVectorFactory = PREMIUM_VECTOR_STYLES[source];
  const premiumRasterFactory = PREMIUM_RASTER_STYLES[source];
  const provider = getApiKeyProvider(source);
  const apiKey = provider ? apiKeys[provider]?.trim() ?? '' : '';
  const sourceOption = BASEMAP_SOURCE_OPTIONS.find(
    (option) => option.id === source,
  );

  if (provider && apiKey && sourceOption && premiumVectorFactory) {
    return {
      style: premiumVectorFactory(apiKey),
      maxZoom: sourceOption.maxZoom,
      attribution: sourceOption.attribution,
    };
  }

  if (provider && apiKey && sourceOption && premiumRasterFactory) {
    return {
      style: createRasterStyle(
        {
          tiles: [premiumRasterFactory(apiKey)],
          tileSize: 256,
          maxzoom: PREMIUM_RASTER_TILE_MAXZOOM[source] ?? 20,
        },
        sourceOption.attribution,
      ),
      maxZoom: sourceOption.maxZoom,
      attribution: sourceOption.attribution,
    };
  }

  return {
    style: SATELLITE_STYLE,
    maxZoom: 19,
    attribution: getAttribution(source),
  };
}

/**
 * 矢量源以样式 JSON 描述图层，可以在加载后逐层开关；
 * 栅格瓦片的标注已经画进图片里，无法安全拆分。
 */
export function isVectorBasemap(
  source: BasemapSource,
  apiKeys: BasemapApiKeys = {},
) {
  return typeof resolveBasemapStyle(source, apiKeys).style === 'string';
}

/** 只调整矢量样式中的 symbol 图层；几何底图和自定义 SVG 路线不受影响。 */
export function applyBasemapLabelVisibility(
  map: MaplibreMap,
  visible: boolean,
) {
  if (!map.isStyleLoaded()) {
    map.once('idle', () => applyBasemapLabelVisibility(map, visible));
    return;
  }

  const visibility = visible ? 'visible' : 'none';

  for (const layer of map.getStyle().layers ?? []) {
    if (layer.type === 'symbol') {
      map.setLayoutProperty(layer.id, 'visibility', visibility);
    }
  }
}
