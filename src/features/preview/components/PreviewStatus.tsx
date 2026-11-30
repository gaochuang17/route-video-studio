import type { RouteState } from '../../../types';
import statusStyles from './PreviewStatus.module.css';

type PreviewStatusProps = {
  route: RouteState;
  styleLoading: boolean;
  basemapError: string | null;
};

export function PreviewStatus({
  route,
  styleLoading,
  basemapError,
}: PreviewStatusProps) {
  return (
    <>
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
    </>
  );
}
