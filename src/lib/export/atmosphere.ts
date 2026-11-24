import type { Atmosphere } from '../../types';

export type AtmosphereRendering = {
  map: string;
  cloud: string;
  cloudOpacity: number;
};

export const ATMOSPHERE_FILTERS: Record<Atmosphere, AtmosphereRendering> = {
  original: { map: 'none', cloud: 'none', cloudOpacity: 1 },
  cool: { map: 'saturate(0.76) contrast(1.06)', cloud: 'none', cloudOpacity: 1 },
  night: {
    map: 'brightness(0.64) saturate(0.74) contrast(1.09)',
    cloud: 'saturate(0.48) brightness(0.74)',
    cloudOpacity: 0.42,
  },
  paper: {
    map: 'sepia(0.14) saturate(1.04) brightness(0.98) contrast(1.03)',
    cloud: 'saturate(0.72) sepia(0.08)',
    cloudOpacity: 0.56,
  },
  slate: {
    map: 'grayscale(0.46) brightness(0.94) contrast(1.06)',
    cloud: 'grayscale(0.48) contrast(1.04)',
    cloudOpacity: 0.6,
  },
};

export function resolveAtmosphere(atmosphere: Atmosphere) {
  return ATMOSPHERE_FILTERS[atmosphere] ?? ATMOSPHERE_FILTERS.original;
}
