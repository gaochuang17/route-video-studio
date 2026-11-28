import { useCallback, useState } from 'react';
import type { LabelPlacement, MarkerStyle, Place } from '../../types';

export function useItinerary() {
  const [places, setPlaces] = useState<Place[]>([]);

  const addPlace = useCallback((place: Place) => {
    setPlaces((currentPlaces) => [...currentPlaces, place]);
  }, []);

  const removePlace = useCallback((placeId: string) => {
    setPlaces((currentPlaces) =>
      currentPlaces.filter((place) => place.id !== placeId),
    );
  }, []);

  const movePlace = useCallback((placeId: string, direction: -1 | 1) => {
    setPlaces((currentPlaces) => {
      const currentIndex = currentPlaces.findIndex(
        (place) => place.id === placeId,
      );
      const targetIndex = currentIndex + direction;

      if (
        currentIndex < 0 ||
        targetIndex < 0 ||
        targetIndex >= currentPlaces.length
      ) {
        return currentPlaces;
      }

      const nextPlaces = [...currentPlaces];
      const [movingPlace] = nextPlaces.splice(currentIndex, 1);
      nextPlaces.splice(targetIndex, 0, movingPlace);

      return nextPlaces;
    });
  }, []);

  const updatePlace = useCallback(
    (placeId: string, patch: Partial<Place>) => {
      setPlaces((currentPlaces) =>
        currentPlaces.map((place) =>
          place.id === placeId ? { ...place, ...patch } : place,
        ),
      );
    },
    [],
  );

  const updateLabelPlacement = useCallback(
    (placeId: string, labelPlacement: LabelPlacement | undefined) => {
      updatePlace(placeId, { labelPlacement });
    },
    [updatePlace],
  );

  const updateMarkerStyle = useCallback(
    (placeId: string, markerStyle: MarkerStyle | undefined) => {
      updatePlace(placeId, { markerStyle });
    },
    [updatePlace],
  );

  const updatePauseSeconds = useCallback(
    (placeId: string, seconds: number) => {
      const safeSeconds = Number.isFinite(seconds)
        ? Math.min(30, Math.max(0, seconds))
        : 0;

      updatePlace(placeId, { pauseSeconds: safeSeconds });
    },
    [updatePlace],
  );

  return {
    places,
    addPlace,
    removePlace,
    movePlace,
    updatePlace,
    updateLabelPlacement,
    updateMarkerStyle,
    updatePauseSeconds,
  };
}

