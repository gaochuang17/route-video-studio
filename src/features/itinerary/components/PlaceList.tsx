import { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, Trash2 } from 'lucide-react';
import { MARKER_STYLE_OPTIONS } from '../../../graphics/StopMarker';
import type { LabelPlacement, MarkerStyle, Place } from '../../../types';
import styles from './PlaceList.module.css';

type PlaceListProps = {
  places: Place[];
  onPauseChange: (id: string, seconds: number) => void;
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
  onPauseChange,
  onLabelPlacementChange,
  onMarkerStyleChange,
  onMovePlace,
  onRemovePlace,
}: PlaceListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <ol className={styles.placeList}>
      {places.map((place, index) => {
        const isExpanded = expandedId === place.id;

        return (
          <li key={place.id}>
            <div className={styles.stopCard}>
              <div className={styles.stopHeader}>
                <span className={styles.placeIndex}>{index + 1}</span>
                <button
                  type="button"
                  className={styles.stopToggle}
                  aria-expanded={isExpanded}
                  onClick={() => setExpandedId(isExpanded ? null : place.id)}
                >
                  <strong>{place.name}</strong>
                  <ChevronDown
                    size={13}
                    aria-hidden="true"
                    className={isExpanded ? styles.chevronOpen : styles.chevron}
                  />
                </button>
                <div className={styles.placeActions}>
                  <button
                    type="button"
                    onClick={() => onMovePlace(place.id, -1)}
                    disabled={index === 0}
                    title="上移"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onMovePlace(place.id, 1)}
                    disabled={index === places.length - 1}
                    title="下移"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    className={styles.danger}
                    onClick={() => onRemovePlace(place.id)}
                    title="删除"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
              <small className={styles.stopCoords}>
                {place.lngLat[1].toFixed(4)}, {place.lngLat[0].toFixed(4)}
              </small>
              {isExpanded ? (
                <div className={styles.stopOptions}>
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
                  <label className={styles.pauseRow}>
                    停留
                    <input
                      type="number"
                      min={0}
                      max={30}
                      step={0.5}
                      value={place.pauseSeconds ?? 0}
                      onChange={(event) =>
                        onPauseChange(place.id, Number(event.target.value))
                      }
                    />
                  </label>
                </div>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
