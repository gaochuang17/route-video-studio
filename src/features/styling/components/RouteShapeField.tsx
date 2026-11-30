import type {
  RouteShapeMode,
  RouteSimplificationStrength,
} from '../../../lib/routeShape';
import styles from './RouteShapeField.module.css';

type RouteShapeFieldProps = {
  routeShapeMode: RouteShapeMode;
  simplificationStrength: RouteSimplificationStrength;
  onRouteShapeModeChange: (value: RouteShapeMode) => void;
  onSimplificationStrengthChange: (
    value: RouteSimplificationStrength,
  ) => void;
};

const STRENGTH_LABELS: Record<RouteSimplificationStrength, string> = {
  light: '轻度',
  standard: '标准',
  high: '高度简化',
};

export function RouteShapeField({
  routeShapeMode,
  simplificationStrength,
  onRouteShapeModeChange,
  onSimplificationStrengthChange,
}: RouteShapeFieldProps) {
  return (
    <div className={styles.field}>
      <div className={styles.controlRow}>
        <span className={styles.controlLabel}>形态</span>
        <div className={styles.segmented} role="radiogroup" aria-label="路线形态">
          {(['navigation', 'simplified'] as RouteShapeMode[]).map((mode) => {
            const active = routeShapeMode === mode;

            return (
              <button
                key={mode}
                type="button"
                role="radio"
                aria-checked={active}
                className={active ? styles.segmentActive : styles.segmentButton}
                onClick={() => onRouteShapeModeChange(mode)}
              >
                {mode === 'navigation' ? '导航轨迹' : '简化路线'}
              </button>
            );
          })}
        </div>
      </div>

      <div className={styles.controlRow}>
        <span className={styles.controlLabel}>强度</span>
        <div
          className={`${styles.segmented}${routeShapeMode === 'navigation' ? ` ${styles.disabled}` : ''}`}
          role="radiogroup"
          aria-label="简化强度"
        >
          {(['light', 'standard', 'high'] as RouteSimplificationStrength[]).map(
            (strength) => {
              const active = simplificationStrength === strength;
              const disabled = routeShapeMode === 'navigation';

              return (
                <button
                  key={strength}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={disabled}
                  className={active ? styles.segmentActive : styles.segmentButton}
                  onClick={() => onSimplificationStrengthChange(strength)}
                >
                  {STRENGTH_LABELS[strength]}
                </button>
              );
            },
          )}
        </div>
      </div>

      <p className={styles.hint}>
        {routeShapeMode === 'navigation'
          ? '严格贴合导航轨迹，保留道路细节。'
          : `当前 ${STRENGTH_LABELS[simplificationStrength]}简化，保留地点顺序和主要走向。`}
      </p>
    </div>
  );
}
