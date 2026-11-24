import { StopMarkerShape } from '../../../graphics/StopMarker';
import { getRouteMarkerGeometry } from '../lib/markerGeometry';
import type { ProjectedStopMarker } from '../hooks/usePreviewProjection';
import type { MarkerStyle } from '../../../types';
import markerStyles from './StopMarkers.module.css';

type StopMarkersProps = {
  stopMarkers: ProjectedStopMarker[];
  markerStyle: MarkerStyle;
  scaleFactor: number;
};

export function StopMarkers({
  stopMarkers,
  markerStyle,
  scaleFactor,
}: StopMarkersProps) {
  return (
    <>
      {stopMarkers.map((marker, markerIndex) => {
        const style = marker.markerStyle ?? markerStyle;

        if (style === 'dot') {
          return (
            <div
              key={marker.id}
              className={markerStyles.marker}
              data-marker-style={style}
              style={{
                left: marker.x,
                top: marker.y,
                width: 16 * scaleFactor,
                height: 16 * scaleFactor,
                borderWidth: 3 * scaleFactor,
              }}
            />
          );
        }

        const geometry = getRouteMarkerGeometry(style, scaleFactor);

        return (
          <div
            key={marker.id}
            className={markerStyles.shape}
            data-marker-style={style}
            style={{
              left: marker.x,
              top: marker.y,
              width: geometry.width,
              height: geometry.height,
              transform: geometry.transform,
            }}
          >
            <StopMarkerShape
              style={style}
              number={markerIndex + 1}
              size={geometry.width}
            />
          </div>
        );
      })}
    </>
  );
}
