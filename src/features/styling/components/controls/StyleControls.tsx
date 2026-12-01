import type { ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';
import editorControls from '../editorControls.module.css';
import resetStyles from './StyleResetButton.module.css';

type ControlClassName = {
  wide?: boolean;
};

function controlClass(base: string, { wide = false }: ControlClassName = {}) {
  return wide ? `${base} ${editorControls.span2}` : base;
}

function formatControlValue(value: number) {
  return Number(value.toFixed(2)).toString();
}

export function StyleControlGrid({ children }: { children: ReactNode }) {
  return <div className={editorControls.controlGrid}>{children}</div>;
}

export function StyleToggle({
  checked,
  children,
  disabled,
  onChange,
  wide,
}: {
  checked: boolean;
  children: ReactNode;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  wide?: boolean;
}) {
  return (
    <label
      className={controlClass(editorControls.toggle, { wide })}
    >
      <span className={editorControls.toggleLabel}>{children}</span>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </label>
  );
}

type SelectOption<Value extends string | number> = {
  value: Value;
  label: string;
};

export function StyleSelect<Value extends string | number = string>({
  label,
  value,
  options,
  disabled,
  onChange,
  wide,
}: {
  label: string;
  value: Value;
  options: Array<SelectOption<Value>>;
  disabled?: boolean;
  onChange: (value: Value) => void;
  wide?: boolean;
}) {
  return (
    <label className={controlClass(editorControls.control, { wide })}>
      <span className={editorControls.controlHead}>
        <span className={editorControls.controlLabel}>{label}</span>
      </span>
      <select
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value as Value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** 原生取色器只接收十六进制颜色；含透明度的预设值先落到安全颜色。 */
export function getEditableColor(value: string, fallback: string) {
  return /^#[0-9a-f]{6}$/i.test(value) ? value : fallback;
}

export function StyleColorField({
  label,
  value,
  fallback,
  disabled,
  onChange,
  wide,
}: {
  label: string;
  value: string;
  fallback?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  wide?: boolean;
}) {
  const editableValue =
    fallback === undefined ? value : getEditableColor(value, fallback);

  return (
    <label className={controlClass(editorControls.control, { wide })}>
      <span className={editorControls.controlHead}>
        <span className={editorControls.controlLabel}>{label}</span>
        <span className={editorControls.controlValue}>
          {editableValue.toUpperCase()}
        </span>
      </span>
      <input
        type="color"
        value={editableValue}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

export function StyleSlider({
  label,
  value,
  min,
  max,
  step,
  disabled,
  onChange,
  wide,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  disabled?: boolean;
  onChange: (value: number) => void;
  wide?: boolean;
}) {
  return (
    <label className={controlClass(editorControls.control, { wide })}>
      <span className={editorControls.controlHead}>
        <span className={editorControls.controlLabel}>{label}</span>
        <span className={editorControls.controlValue}>
          {formatControlValue(value)}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

export function StyleEditorTabs<TabId extends string>({
  activeTab,
  tabs,
  ariaLabel,
  onTabChange,
  tabsClassName,
  activeClassName,
}: {
  activeTab: TabId;
  tabs: Array<{ id: TabId; name: string }>;
  ariaLabel: string;
  onTabChange: (tab: TabId) => void;
  tabsClassName: string;
  activeClassName: string;
}) {
  return (
    <div className={tabsClassName} role="tablist" aria-label={ariaLabel}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          className={activeTab === tab.id ? activeClassName : ''}
          onClick={() => onTabChange(tab.id)}
          role="tab"
          aria-selected={activeTab === tab.id}
        >
          {tab.name}
        </button>
      ))}
    </div>
  );
}

export function StyleResetButton({
  disabled,
  onClick,
}: {
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={resetStyles.reset}
      onClick={onClick}
      disabled={disabled}
      aria-label="重置当前样式"
    >
      <RotateCcw size={12} aria-hidden="true" />
      重置
    </button>
  );
}
