import { ROUTE_LINE_STYLE_OPTIONS } from '../../../../lib/routeAppearance';
import type { RouteAppearance, RouteLineStyle } from '../../../../types';
import {
  StyleColorField,
  StyleControlGrid,
  StyleSelect,
  StyleSlider,
  StyleToggle,
} from '../controls/StyleControls';

type PlannedRoutePanelProps = {
  theme: RouteAppearance['planned'];
  onPlannedChange: (patch: Partial<RouteAppearance['planned']>) => void;
};

export function PlannedRoutePanel({
  theme,
  onPlannedChange,
}: PlannedRoutePanelProps) {
  return (
    <StyleControlGrid>
      <StyleToggle
        wide
        checked={theme.enabled}
        onChange={(enabled) => onPlannedChange({ enabled })}
      >
        显示计划路线
      </StyleToggle>

      <StyleSelect<RouteLineStyle>
        wide
        label="线型"
        value={theme.lineStyle}
        options={ROUTE_LINE_STYLE_OPTIONS.map((option) => ({
          value: option.id,
          label: option.name,
        }))}
        onChange={(lineStyle) => onPlannedChange({ lineStyle })}
      />

      <StyleColorField
        label="颜色"
        value={theme.color}
        onChange={(color) => onPlannedChange({ color })}
      />

      <StyleSlider
        label="宽度"
        min={1}
        max={16}
        step={0.2}
        value={theme.width}
        onChange={(width) => onPlannedChange({ width })}
      />

      <StyleSlider
        label="不透明"
        min={5}
        max={100}
        value={Math.round(theme.opacity * 100)}
        onChange={(value) => onPlannedChange({ opacity: value / 100 })}
      />

      <StyleToggle
        checked={theme.roundCap}
        onChange={(roundCap) => onPlannedChange({ roundCap })}
      >
        圆头
      </StyleToggle>

      {theme.lineStyle !== 'solid' ? (
        <>
          <StyleSlider
            label="实段"
            min={0.4}
            max={28}
            step={0.2}
            value={theme.dashLength}
            onChange={(dashLength) => onPlannedChange({ dashLength })}
          />

          <StyleSlider
            label="间隔"
            min={1}
            max={36}
            step={0.2}
            value={theme.gapLength}
            onChange={(gapLength) => onPlannedChange({ gapLength })}
          />
        </>
      ) : null}
    </StyleControlGrid>
  );
}
