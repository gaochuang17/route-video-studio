import type { LngLat } from '../../../types';

export type GeocodeResult = {
  id: string;
  name: string;
  address: string;
  lngLat: LngLat;
};

export type GeneratedRoute = {
  geometry: LngLat[];
  distanceKm: number;
  warning?: string;
};
