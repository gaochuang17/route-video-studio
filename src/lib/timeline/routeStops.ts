import type { Place, RouteLine } from '../../types';
import { distanceAlongRoute } from '../geo';
import type { TimelineStopInput } from './types';

/**
 * 用户站点是时间轴的语义锚点；OSRM 返回的道路坐标不生成停留段。
 * 站点到路线的投影距离在这里统一计算，后续预览和导出共享结果。
 */
export function createTimelineStops(
  routeLine: RouteLine,
  places: Place[],
): TimelineStopInput[] {
  return places.map((place) => ({
    placeId: place.id,
    distanceKm: distanceAlongRoute(routeLine, place.lngLat),
    pauseSeconds: place.pauseSeconds,
  }));
}
