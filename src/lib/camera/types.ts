import type { LngLat } from '../../types';

export type FollowCameraPath = {
  stations: Array<{
    /** 采样镜头时使用的真实路线里程；镜头层不再单独变速。 */
    distanceKm: number;
    /** 生成安全窗口时对应的真实车辆里程。 */
    vehicleDistanceKm: number;
    center: LngLat;
  }>;
  totalDistanceKm: number;
  zoom: number;
  smoothingSpanKm: number;
  sinuosity: number;
  /**
   * 平滑地形高程剖面（米），长度与 stations 一致；
   * 仅在"平稳相机高度"开关开启且有可用地形数据时填充。
   */
  elevationProfile?: number[];
};

export type CreateFollowCameraPathOptions = {
  followZoom: number;
  viewportWidth: number;
  viewportHeight: number;
  stationCount?: number;
};
