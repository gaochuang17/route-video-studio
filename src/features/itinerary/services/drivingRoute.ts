import type { LngLat, Place } from '../../../types';
import type { GeneratedRoute } from './serviceTypes';

/** MVP 使用公共 OSRM 服务；正式产品应替换为可配置的导航服务适配器。 */
export async function fetchDrivingRoute(
  places: Place[],
  signal?: AbortSignal,
): Promise<GeneratedRoute> {
  const coordinates = places.map((place) => place.lngLat.join(',')).join(';');
  // overview=full 保留导航服务返回的完整道路折线，避免简化概览造成路线变形。
  const url = `https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson`;
  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(`导航服务返回 ${response.status}`);
  }

  const data = (await response.json()) as {
    code: string;
    routes?: Array<{
      distance: number;
      geometry: { coordinates: LngLat[] };
    }>;
  };

  if (data.code !== 'Ok' || !data.routes?.[0]) {
    throw new Error('导航服务没有找到可用路线');
  }

  return {
    geometry: data.routes[0].geometry.coordinates,
    distanceKm: data.routes[0].distance / 1000,
  };
}
