import type {
  Atmosphere,
  BasemapSource,
  QuickPreset,
  ViewMode,
} from '../types';

export type AtmosphereOption = {
  id: Atmosphere;
  name: string;
  description: string;
};

export type ViewModeOption = {
  id: ViewMode;
  name: string;
  description: string;
};

export type QuickPresetOption = {
  id: QuickPreset;
  name: string;
  basemapSource: BasemapSource;
  atmosphere: Atmosphere;
  viewMode: ViewMode;
};

export const ATMOSPHERE_OPTIONS: AtmosphereOption[] = [
  {
    id: 'original',
    name: '原色',
    description: '保留底图的自然色彩。',
  },
  {
    id: 'cool',
    name: '冷静制图',
    description: '降低饱和度，突出路线。',
  },
  {
    id: 'night',
    name: '暗夜',
    description: '压暗画面，适合光线主题。',
  },
  {
    id: 'paper',
    name: '暖纸',
    description: '加入轻暖调，接近旅行手账。',
  },
  {
    id: 'slate',
    name: '极简灰',
    description: '降低色彩干扰，画面更干净。',
  },
];

export const VIEW_MODE_OPTIONS: ViewModeOption[] = [
  {
    id: 'flat',
    name: '平面',
    description: '俯视平面视角，画面稳定。',
  },
  {
    id: 'overhead',
    name: '3D 俯视',
    description: '轻度透视加地形隆起，兼顾全貌。',
  },
  {
    id: 'side',
    name: '3D 侧视',
    description: '强透视视角，山地路线更有电影感。',
  },
];

export const QUICK_PRESET_OPTIONS: QuickPresetOption[] = [
  {
    id: 'classic',
    name: '经典导航',
    basemapSource: 'esri-imagery',
    atmosphere: 'original',
    viewMode: 'flat',
  },
  {
    id: 'documentary',
    name: '纪录片路线',
    basemapSource: 'esri-relief',
    atmosphere: 'cool',
    viewMode: 'overhead',
  },
  {
    id: 'night',
    name: '暗夜光轨',
    basemapSource: 'carto-dark',
    atmosphere: 'night',
    viewMode: 'flat',
  },
  {
    id: 'minimal',
    name: '极简制图',
    basemapSource: 'openfreemap-positron',
    atmosphere: 'slate',
    viewMode: 'flat',
  },
  {
    id: 'journal',
    name: '旅行日志',
    basemapSource: 'carto-voyager',
    atmosphere: 'paper',
    viewMode: 'flat',
  },
];

export const DEFAULT_ATMOSPHERE: Atmosphere = 'original';
export const DEFAULT_VIEW_MODE: ViewMode = 'flat';

export function getAtmosphereName(atmosphere: Atmosphere) {
  return ATMOSPHERE_OPTIONS.find((option) => option.id === atmosphere)?.name ?? '';
}

export function getViewModeName(viewMode: ViewMode) {
  return VIEW_MODE_OPTIONS.find((option) => option.id === viewMode)?.name ?? '';
}

export function getQuickPresetName(preset: QuickPreset) {
  return QUICK_PRESET_OPTIONS.find((option) => option.id === preset)?.name ?? '';
}

/** 只有画面三项配置都精确匹配预设时，才继续显示该预设名。 */
export function getActiveQuickPreset(
  basemapSource: BasemapSource,
  atmosphere: Atmosphere,
  viewMode: ViewMode,
): QuickPreset | null {
  return (
    QUICK_PRESET_OPTIONS.find(
      (option) =>
        option.basemapSource === basemapSource &&
        option.atmosphere === atmosphere &&
        option.viewMode === viewMode,
    )?.id ?? null
  );
}
