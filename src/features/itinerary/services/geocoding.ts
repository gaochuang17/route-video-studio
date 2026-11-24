import type { LngLat } from '../../../types';
import type { GeocodeResult } from './serviceTypes';

export async function searchPlace(
  query: string,
  signal?: AbortSignal,
): Promise<GeocodeResult[]> {
  const params = new URLSearchParams({
    format: 'jsonv2',
    limit: '5',
    addressdetails: '1',
    'accept-language': 'zh-CN',
    q: query,
  });
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?${params.toString()}`,
    { signal },
  );

  if (!response.ok) {
    throw new Error(`地点搜索失败（${response.status}）`);
  }

  const results = (await response.json()) as Array<{
    place_id: number;
    display_name: string;
    name?: string;
    lat: string;
    lon: string;
  }>;

  return results.map((item) => ({
    id: `geocode-${item.place_id}`,
    name: item.name || item.display_name.split(',')[0],
    address: item.display_name,
    lngLat: [Number(item.lon), Number(item.lat)] as LngLat,
  }));
}
