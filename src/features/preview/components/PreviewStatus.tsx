import type { RouteState } from '../../../types';
import statusStyles from './PreviewStatus.module.css';

type PreviewStatusProps = {
  route: RouteState;
  routeDistanceKm: number;
  traveledDistanceKm: number;
  styleLoading: boolean;
  basemapError: string | null;
};

export function PreviewStatus({
  route,
  routeDistanceKm,
  traveledDistanceKm,
  styleLoading,
  basemapError,
}: PreviewStatusProps) {
  return (
    <>
      {route.status === 'ready' && routeDistanceKm > 0 ? (
        <div className={statusStyles.stats}>
          {traveledDistanceKm.toFixed(1)} / {routeDistanceKm.toFixed(1)} km
        </div>
      ) : null}

      {route.status === 'loading' ? (
        <div className={statusStyles.loading}>正在生成导航路线...</div>
      ) : null}

      {styleLoading ? (
        <div className={statusStyles.loading}>正在加载底图...</div>
      ) : null}

      {basemapError ? (
        <div className={`${statusStyles.loading} ${statusStyles.error}`}>
          {basemapError}
        </div>
      ) : null}

      {route.status === 'idle' ? (
        <div className={statusStyles.empty}>
          <strong className={statusStyles.emptyTitle}>预览区</strong>
          <p className={statusStyles.emptyDescription}>
            添加两个以上地点后自动生成路线动画。
          </p>
        </div>
      ) : null}
    </>
  );
}
