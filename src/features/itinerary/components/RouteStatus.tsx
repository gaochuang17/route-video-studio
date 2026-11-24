import { Loader2 } from 'lucide-react';
import type { RouteState } from '../../../types';
import animations from '../../../ui/animations.module.css';
import styles from './RouteStatus.module.css';

type RouteStatusProps = {
  route: RouteState;
};

export function RouteStatus({ route }: RouteStatusProps) {
  return (
    <section className={styles.status}>
      {route.status === 'loading' ? (
        <>
          <Loader2 className={animations.spin} size={15} />
          正在生成导航路线...
        </>
      ) : null}

      {route.status === 'ready' && route.warning ? (
        <p>{route.warning}</p>
      ) : null}

      {route.status === 'ready' && route.distanceKm ? (
        <strong>全程 {route.distanceKm.toFixed(1)} km</strong>
      ) : null}

      {route.status === 'idle' ? <p>等待至少两个地点</p> : null}
    </section>
  );
}
