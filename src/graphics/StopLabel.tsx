import type { CSSProperties } from 'react';
import type {
  LabelAppearance,
  LabelPlacement,
  LabelStyle,
  ResolvedLabelAppearance,
} from '../types';
import { resolveLabelTheme } from '../lib/labelThemes';
import labelStyles from './StopLabel.module.css';

export type LabelStyleOption = {
  id: LabelStyle;
  name: string;
};

/** 预设入口已移除；精修器统一基于这套可读性优先的默认标签。 */
export const DEFAULT_LABEL_STYLE: LabelStyle = 'bubble';

const LABEL_VARIANT_CLASSES: Record<LabelStyle, string> = {
  bubble: labelStyles.bubble,
  plate: labelStyles.plate,
  minimal: '',
  numbered: labelStyles.numbered,
};

function withOpacity(color: string, opacity: number): string {
  if (!/^#[0-9a-f]{3,8}$/i.test(color)) {
    return color;
  }

  const value = color.slice(1);
  const channels = value.length === 3
    ? value.split('').map((item) => item + item).join('')
    : value.slice(0, 6);
  const red = Number.parseInt(channels.slice(0, 2), 16);
  const green = Number.parseInt(channels.slice(2, 4), 16);
  const blue = Number.parseInt(channels.slice(4, 6), 16);

  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
}

function getShadowFilter(
  theme: ResolvedLabelAppearance,
  scaleFactor: number,
): string | undefined {
  if (theme.shadow.mode === 'none') {
    return undefined;
  }

  const color = withOpacity(theme.shadow.color, theme.shadow.opacity);
  const blur = theme.shadow.blur * scaleFactor;

  if (theme.shadow.mode === 'glow') {
    return `drop-shadow(0 0 ${blur * 0.55}px ${color}) drop-shadow(0 0 ${blur}px ${color})`;
  }

  return `drop-shadow(${theme.shadow.offsetX * scaleFactor}px ${theme.shadow.offsetY * scaleFactor}px ${blur}px ${color})`;
}

/** 尾巴跟随底牌颜色；关闭底牌时自动隐藏，避免极简字产生孤立箭头。 */
function getLabelTailStyle(
  theme: ResolvedLabelAppearance,
  placement: LabelPlacement,
  scaleFactor: number,
): CSSProperties | null {
  if (!theme.plate.enabled || !theme.tail.enabled) {
    return null;
  }

  const length = theme.tail.length * scaleFactor;
  const thickness = theme.tail.thickness * scaleFactor;
  const tailColor = withOpacity(theme.tail.color, theme.tail.opacity);

  if (placement === 'left') {
    return {
      right: -length,
      top: '50%',
      borderTop: `${thickness}px solid transparent`,
      borderBottom: `${thickness}px solid transparent`,
      borderLeft: `${length}px solid ${tailColor}`,
      transform: 'translateY(-50%)',
    };
  }

  if (placement === 'right') {
    return {
      left: -length,
      top: '50%',
      borderTop: `${thickness}px solid transparent`,
      borderBottom: `${thickness}px solid transparent`,
      borderRight: `${length}px solid ${tailColor}`,
      transform: 'translateY(-50%)',
    };
  }

  if (placement === 'top') {
    return {
      left: '50%',
      bottom: -length,
      borderLeft: `${thickness}px solid transparent`,
      borderRight: `${thickness}px solid transparent`,
      borderTop: `${length}px solid ${tailColor}`,
      transform: 'translateX(-50%)',
    };
  }

  if (placement === 'bottom') {
    return {
      left: '50%',
      top: -length,
      borderLeft: `${thickness}px solid transparent`,
      borderRight: `${thickness}px solid transparent`,
      borderBottom: `${length}px solid ${tailColor}`,
      transform: 'translateX(-50%)',
    };
  }

  return null;
}

function createStopLabelStyle(
  theme: ResolvedLabelAppearance,
  scaleFactor: number,
): CSSProperties {
  return {
    display: theme.badge.enabled ? 'inline-flex' : undefined,
    alignItems: theme.badge.enabled ? 'center' : undefined,
    fontFamily: theme.fontFamily,
    fontWeight: theme.fontWeight,
    fontSize: theme.fontSize * scaleFactor,
    letterSpacing: `${theme.letterSpacing}em`,
    color: withOpacity(theme.fill, theme.fillOpacity),
    background: theme.plate.enabled
      ? withOpacity(theme.plate.fill, theme.plate.opacity)
      : 'transparent',
    borderRadius: theme.plate.enabled
      ? theme.plate.radius * scaleFactor
      : 0,
    padding: theme.plate.enabled
      ? `${theme.plate.paddingY * scaleFactor}px ${theme.plate.paddingX * scaleFactor}px`
      : `${theme.plate.paddingY * scaleFactor}px ${theme.plate.paddingX * scaleFactor}px`,
    border:
      theme.plate.enabled && theme.plate.borderWidth > 0
        ? `${theme.plate.borderWidth * scaleFactor}px solid ${withOpacity(
            theme.plate.borderColor,
            1,
          )}`
        : undefined,
    backdropFilter:
      theme.plate.enabled && theme.plate.blur > 0
        ? `blur(${theme.plate.blur * scaleFactor}px)`
        : undefined,
    filter: getShadowFilter(theme, scaleFactor),
    WebkitTextStroke:
      theme.stroke.enabled && theme.stroke.width > 0
        ? `${theme.stroke.width * scaleFactor}px ${withOpacity(
            theme.stroke.color,
            theme.stroke.opacity,
          )}`
        : undefined,
    paintOrder: 'stroke fill',
  };
}

type StopLabelBodyProps = {
  style: LabelStyle;
  appearance?: Partial<LabelAppearance>;
  name: string;
  number?: number;
  placement?: LabelPlacement;
  scaleFactor: number;
  approachScale?: number;
  transformOrigin?: string;
};

/** 预览画面和左侧样式预览共用同一份标签渲染。 */
export function StopLabelBody({
  style,
  appearance,
  name,
  number = 1,
  placement = 'right',
  scaleFactor,
  approachScale = 1,
  transformOrigin = 'center center',
}: StopLabelBodyProps) {
  const theme = resolveLabelTheme(style, appearance);
  const tailStyle = getLabelTailStyle(theme, placement, scaleFactor);
  const badgeSize = theme.badge.size * scaleFactor;
  const hasAppearance = Boolean(appearance && Object.keys(appearance).length > 0);

  return (
    <div
      className={[labelStyles.label, LABEL_VARIANT_CLASSES[style]]
        .filter(Boolean)
        .join(' ')}
      data-label-body=""
      data-label-custom={hasAppearance || undefined}
      style={{
        ...createStopLabelStyle(theme, scaleFactor),
        transform: `scale(${approachScale})`,
        transformOrigin,
      }}
    >
      {theme.badge.enabled ? (
        <span
          aria-hidden="true"
          className={labelStyles.badge}
          style={{
            width: badgeSize,
            height: badgeSize,
            minWidth: badgeSize,
            borderRadius: theme.badge.radius * scaleFactor,
            background: theme.badge.fill,
            color: theme.badge.text,
            borderColor: theme.badge.border,
            fontSize: badgeSize * 0.52,
            fontWeight: theme.fontWeight,
            marginRight: theme.badge.gap * scaleFactor,
          }}
        >
          {number.toString().padStart(2, '0')}
        </span>
      ) : null}
      <span>{name}</span>
      {tailStyle ? (
        <span aria-hidden="true" className={labelStyles.tail} style={tailStyle} />
      ) : null}
    </div>
  );
}
