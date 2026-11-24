import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import { MARKER_STYLE_OPTIONS } from '../../../graphics/StopMarker';
import type { LabelPlacement, MarkerStyle, Place } from '../../../types';
import styles from './PlaceList.module.css';

type PlaceListProps = {
  places: Place[];
  onLabelPlacementChange: (
    id: string,
    value: LabelPlacement | undefined,
  ) => void;
  onMarkerStyleChange: (
    id: string,
    value: MarkerStyle | undefined,
  ) => void;
  onMovePlace: (id: string, direction: -1 | 1) => void;
  onRemovePlace: (id: string) => void;
};

export function PlaceList({
  places,
  onLabelPlacementChange,
  onMarkerStyleChange,
  onMovePlace,
  onRemovePlace,
}: PlaceListProps) {
  return (
    <ol className={styles.placeList}>
      {places.map((place, index) => (
        <li key={place.id}>
          <div className={styles.placeIndex}>{index + 1}</div>
          <div className={styles.placeBody}>
            <strong>{place.name}</strong>
            <small>
              {place.lngLat[1].toFixed(4)}, {place.lngLat[0].toFixed(4)}
            </small>
            <label className={styles.markerRow}>
              标记
              <select
                value={place.markerStyle ?? ''}
                onChange={(event) => {
                  const value = event.target.value;
                  onMarkerStyleChange(
                    place.id,
                    value === '' ? undefined : (value as MarkerStyle),
                  );
                }}
              >
                <option value="">跟随全局</option>
                {MARKER_STYLE_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.directionRow}>
              标签方向
              <select
                value={place.labelPlacement ?? ''}
                onChange={(event) => {
                  const value = event.target.value;
                  onLabelPlacementChange(
                    place.id,
                    value === '' ? undefined : (value as LabelPlacement),
                  );
                }}
              >
                <option value="">自动</option>
                <option value="left">左侧</option>
                <option value="right">右侧</option>
                <option value="top">上方</option>
                <option value="bottom">下方</option>
              </select>
            </label>
          </div>
          <div className={styles.placeActions}>
            <button
              type="button"
              onClick={() => onMovePlace(place.id, -1)}
              disabled={index === 0}
              title="上移"
            >
              <ArrowUp size={14} />
            </button>
            <button
              type="button"
              onClick={() => onMovePlace(place.id, 1)}
              disabled={index === places.length - 1}
              title="下移"
            >
              <ArrowDown size={14} />
            </button>
            <button
              type="button"
              className={styles.danger}
              onClick={() => onRemovePlace(place.id)}
              title="删除"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </li>
      ))}
    </ol>
  );
}

