import type { ProjectedCityMarker } from '../hooks/usePreviewProjection';
import cityStyles from './NearbyCityMarkers.module.css';

type NearbyCityMarkersProps = {
  cityMarkers: ProjectedCityMarker[];
  scaleFactor: number;
};

export function NearbyCityMarkers({
  cityMarkers,
  scaleFactor,
}: NearbyCityMarkersProps) {
  return (
    <>
      {cityMarkers.map((city) => (
        <div key={`city-${city.name}`}>
          <div
            className={cityStyles.marker}
            style={{
              left: city.x,
              top: city.y,
              width: 9 * scaleFactor,
              height: 9 * scaleFactor,
              borderWidth: 1.8 * scaleFactor,
            }}
          />
          <div
            className={cityStyles.label}
            style={{
              left: city.x,
              top: city.y,
              marginTop: -14 * scaleFactor,
              fontSize: 13.5 * scaleFactor,
              padding: `${5 * scaleFactor}px ${10 * scaleFactor}px`,
              borderRadius: 7 * scaleFactor,
              boxShadow: `0 ${2 * scaleFactor}px ${6 * scaleFactor}px rgba(9, 18, 28, 0.14)`,
            }}
          >
            {city.name}
          </div>
        </div>
      ))}
    </>
  );
}
