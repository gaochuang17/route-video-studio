import type { Place } from '../../../types';
import type { GeneratedRoute } from './serviceTypes';

export function createStraightRoute(places: Place[]): GeneratedRoute {
  return {
    geometry: places.map((place) => place.lngLat),
    distanceKm: 0,
    warning: '导航服务不可用，已临时使用直线连接。',
  };
}
