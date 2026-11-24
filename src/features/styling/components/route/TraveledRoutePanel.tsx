import {
  ROUTE_COLOR_MODE_OPTIONS,
  ROUTE_LINE_STYLE_OPTIONS,
} from '../../../../lib/routeAppearance';
import type {
  RouteAppearance,
  RouteColorMode,
  RouteLineStyle,
} from '../../../../types';
import {
  StyleColorField,
  StyleControlGrid,
  StyleSelect,
  StyleSlider,
  StyleToggle,
} from '../controls/StyleControls';

type TraveledRoutePanelProps = {
  theme: RouteAppearance['traveled'];
  onTraveledChange: (patch: Partial<RouteAppearance['traveled']>) => void;
};

export function TraveledRoutePanel({
  theme,
  onTraveledChange,
}: TraveledRoutePanelProps) {
  return (
    <StyleControlGrid>
      <StyleToggle
        wide
        checked={theme.enabled}
        onChange={(enabled) => onTraveledChange({ enabled })}
      >
        显示已行驶路线
      </StyleToggle>

      <StyleSelect<RouteColorMode>
        wide
        label="颜色模式"
        value={theme.colorMode}
        options={ROUTE_COLOR_MODE_OPTIONS.map((option) => ({
          value: option.id,
          label: option.name,
        }))}
        onChange={(colorMode) => onTraveledChange({ colorMode })}
      />

      <StyleColorField
        label="主色"
        value={theme.color}
        onChange={(color) => onTraveledChange({ color })}
      />

      <StyleColorField
        label="尾色"
        value={theme.tailColor}
        disabled={theme.colorMode === 'solid'}
        onChange={(tailColor) => onTraveledChange({ tailColor })}
      />

      <StyleSlider
        label="宽度"
        min={1}
        max={18}
        step={0.2}
        value={theme.width}
        onChange={(width) => onTraveledChange({ width })}
      />

      <StyleSlider
        label="不透明"
        min={5}
        max={100}
        value={Math.round(theme.opacity * 100)}
        onChange={(value) => onTraveledChange({ opacity: value / 100 })}
      />

      <StyleSelect<RouteLineStyle>
        wide
        label="线型"
        value={theme.lineStyle}
        options={ROUTE_LINE_STYLE_OPTIONS.map((option) => ({
          value: option.id,
          label: option.name,
        }))}
        onChange={(lineStyle) => onTraveledChange({ lineStyle })}
      />

      {theme.lineStyle !== 'solid' ? (
        <>
          <StyleSlider
            label="实段"
            min={0.4}
            max={28}
            step={0.2}
            value={theme.dashLength}
            onChange={(dashLength) => onTraveledChange({ dashLength })}
          />

          <StyleSlider
            label="间隔"
            min={1}
            max={36}
            step={0.2}
            value={theme.gapLength}
            onChange={(gapLength) => onTraveledChange({ gapLength })}
          />
        </>
      ) : null}

      <StyleToggle
        wide
        checked={theme.roundCap}
        onChange={(roundCap) => onTraveledChange({ roundCap })}
      >
        圆头
      </StyleToggle>
    </StyleControlGrid>
  );
}
