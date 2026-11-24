import type {
  LabelAppearance,
  LabelStyle,
  ResolvedLabelAppearance,
} from '../types';

export type LabelFontOption = {
  id: string;
  name: string;
  stack: string;
};

export const LABEL_FONT_OPTIONS: LabelFontOption[] = [
  {
    id: 'system-sans',
    name: '系统黑体',
    stack:
      'system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif',
  },
  {
    id: 'pingfang',
    name: '苹方黑体',
    stack:
      '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", sans-serif',
  },
  {
    id: 'noto-sans',
    name: '思源黑体',
    stack:
      '"Noto Sans SC", "Source Han Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif',
  },
  {
    id: 'songti',
    name: '宋体标题',
    stack:
      '"Songti SC", "Noto Serif SC", "Source Han Serif SC", "SimSun", serif',
  },
  {
    id: 'noto-serif',
    name: '思源宋体',
    stack:
      '"Noto Serif SC", "Source Han Serif SC", "Songti SC", "SimSun", serif',
  },
  {
    id: 'kaiti',
    name: '楷体手写',
    stack: '"Kaiti SC", "KaiTi", "STKaiti", "Noto Serif SC", serif',
  },
  {
    id: 'yuanti',
    name: '圆体轻松',
    stack: '"Yuanti SC", "YouYuan", "PingFang SC", "Noto Sans SC", sans-serif',
  },
];

function appearance(value: LabelAppearance): ResolvedLabelAppearance {
  return value;
}

export function getLabelTheme(style: LabelStyle): ResolvedLabelAppearance {
  if (style === 'plate') {
    return appearance({
      fontFamily: LABEL_FONT_OPTIONS[0].stack,
      fontWeight: 700,
      fontSize: 18,
      letterSpacing: 0.055,
      fill: '#141c18',
      fillOpacity: 1,
      stroke: { enabled: false, width: 1.5, color: '#141c18', opacity: 0.7 },
      shadow: {
        mode: 'drop',
        offsetX: 0,
        offsetY: 4,
        blur: 12,
        color: '#09121c',
        opacity: 0.24,
      },
      plate: {
        enabled: true,
        fill: '#ffffff',
        opacity: 0.96,
        borderWidth: 1.5,
        borderColor: '#141c18',
        radius: 8,
        paddingX: 16,
        paddingY: 9,
        blur: 0,
      },
      tail: {
        enabled: true,
        length: 14,
        thickness: 8,
        color: '#ffffff',
        opacity: 0.96,
      },
      badge: { enabled: false, fill: '#ffffff', text: '#141c18', border: '#ffffff', radius: 6, size: 30, gap: 10 },
    });
  }

  if (style === 'minimal') {
    return appearance({
      fontFamily: LABEL_FONT_OPTIONS[0].stack,
      fontWeight: 700,
      fontSize: 18,
      letterSpacing: 0.062,
      fill: '#ffffff',
      fillOpacity: 1,
      stroke: { enabled: false, width: 2, color: '#0a121c', opacity: 0.9 },
      shadow: {
        mode: 'glow',
        offsetX: 0,
        offsetY: 1,
        blur: 9,
        color: '#0a121c',
        opacity: 0.52,
      },
      plate: {
        enabled: false,
        fill: '#0e161c',
        opacity: 0,
        borderWidth: 0,
        borderColor: '#ffffff',
        radius: 0,
        paddingX: 2,
        paddingY: 1,
        blur: 0,
      },
      tail: { enabled: false, length: 14, thickness: 8, color: '#ffffff', opacity: 0.9 },
      badge: { enabled: false, fill: '#ffffff', text: '#141c18', border: '#ffffff', radius: 6, size: 30, gap: 10 },
    });
  }

  if (style === 'numbered') {
    return appearance({
      fontFamily: LABEL_FONT_OPTIONS[0].stack,
      fontWeight: 700,
      fontSize: 18,
      letterSpacing: 0.055,
      fill: '#ffffff',
      fillOpacity: 1,
      stroke: { enabled: false, width: 1.5, color: '#141c18', opacity: 0.7 },
      shadow: {
        mode: 'drop',
        offsetX: 0,
        offsetY: 4,
        blur: 12,
        color: '#09121c',
        opacity: 0.24,
      },
      plate: {
        enabled: true,
        fill: '#000000',
        opacity: 0.72,
        borderWidth: 0,
        borderColor: '#ffffff',
        radius: 9,
        paddingX: 12,
        paddingY: 7,
        blur: 0,
      },
      tail: {
        enabled: true,
        length: 14,
        thickness: 8,
        color: '#000000',
        opacity: 0.72,
      },
      badge: {
        enabled: true,
        fill: '#ffffff',
        text: '#141c18',
        border: 'rgba(255, 255, 255, 0.5)',
        radius: 6,
        size: 28,
        gap: 10,
      },
    });
  }

  return appearance({
    fontFamily: LABEL_FONT_OPTIONS[0].stack,
    fontWeight: 700,
    fontSize: 18,
    letterSpacing: 0.055,
    fill: '#ffffff',
    fillOpacity: 1,
    stroke: { enabled: false, width: 1.5, color: '#ffffff', opacity: 0.7 },
    shadow: {
      mode: 'drop',
      offsetX: 0,
      offsetY: 4,
      blur: 12,
      color: '#09121c',
      opacity: 0.24,
    },
    plate: {
      enabled: false,
      fill: '#000000',
      opacity: 0.7,
      borderWidth: 0,
      borderColor: '#ffffff',
      radius: 10,
      paddingX: 18,
      paddingY: 10,
      blur: 0,
    },
    tail: {
      enabled: false,
      length: 14,
      thickness: 8,
      color: '#000000',
      opacity: 0.7,
    },
    badge: { enabled: false, fill: '#ffffff', text: '#141c18', border: 'rgba(255, 255, 255, 0.5)', radius: 6, size: 30, gap: 10 },
  });
}

export function resolveLabelTheme(
  style: LabelStyle,
  override?: Partial<LabelAppearance>,
): ResolvedLabelAppearance {
  const base = getLabelTheme(style);

  if (!override) {
    return base;
  }

  return {
    ...base,
    ...override,
    stroke: { ...base.stroke, ...override.stroke },
    shadow: { ...base.shadow, ...override.shadow },
    plate: { ...base.plate, ...override.plate },
    tail: { ...base.tail, ...override.tail },
    badge: { ...base.badge, ...override.badge },
  };
}

export function getFontName(stack: string): string {
  return LABEL_FONT_OPTIONS.find((option) => option.stack === stack)?.name ?? '自定义';
}
