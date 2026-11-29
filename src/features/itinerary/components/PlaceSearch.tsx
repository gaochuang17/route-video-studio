import { useEffect, useRef, useState } from 'react';
import { Loader2, MapPin, Plus, Search, X } from 'lucide-react';
import animations from '../../../ui/animations.module.css';
import { searchPlace } from '../services/geocoding';
import type { GeocodeResult } from '../services/serviceTypes';
import type { Place } from '../../../types';
import { Button } from '../../../ui/Button';
import { IconButton } from '../../../ui/IconButton';
import styles from './PlaceSearch.module.css';

type PlaceSearchProps = {
  onAddPlace: (place: Place) => void;
};

export function PlaceSearch({ onAddPlace }: PlaceSearchProps) {
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [manualName, setManualName] = useState('');
  const [manualLng, setManualLng] = useState('');
  const [manualLat, setManualLat] = useState('');
  const searchTokenRef = useRef(0);

  useEffect(() => {
    if (!query.trim()) {
      searchTokenRef.current += 1;
      setResults([]);
      setSearchError('');
    }
  }, [query]);

  const runSearch = async () => {
    if (!query.trim() || searching) {
      return;
    }

    const requestId = ++searchTokenRef.current;
    setSearching(true);
    setSearchError('');

    try {
      const found = await searchPlace(query.trim());
      if (requestId !== searchTokenRef.current) {
        return;
      }

      setResults(found);

      if (found.length === 0) {
        setSearchError('没有找到匹配地点');
      }
    } catch (error) {
      setSearchError(error instanceof Error ? error.message : '地点搜索失败');
    } finally {
      if (requestId === searchTokenRef.current) {
        setSearching(false);
      }
    }
  };

  const clearSearch = () => {
    searchTokenRef.current += 1;
    setQuery('');
    setResults([]);
    setSearchError('');
  };

  const addManualPlace = () => {
    const lng = Number(manualLng);
    const lat = Number(manualLat);

    if (!manualName.trim()) {
      setSearchError('请输入地点名称');
      return;
    }

    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      setSearchError('经度必须在 -180 到 180 之间');
      return;
    }

    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      setSearchError('纬度必须在 -90 到 90 之间');
      return;
    }

    onAddPlace({
      id: crypto.randomUUID(),
      name: manualName.trim(),
      lngLat: [lng, lat],
    });
    setManualName('');
    setManualLng('');
    setManualLat('');
    setSearchError('');
  };

  return (
    <>
      <div className={styles.searchRow}>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              void runSearch();
            }
          }}
          placeholder="搜索城市、景区、地址"
        />
        {query ? (
          <IconButton
            onClick={clearSearch}
            disabled={searching}
            title="清空搜索"
            aria-label="清空搜索"
          >
            <X size={16} />
          </IconButton>
        ) : null}
        <IconButton
          onClick={() => void runSearch()}
          disabled={searching}
          title="搜索地点"
        >
          {searching ? (
            <Loader2 className={animations.spin} size={16} />
          ) : (
            <Search size={16} />
          )}
        </IconButton>
      </div>

      {searchError ? <p className={styles.formError}>{searchError}</p> : null}

      {results.length > 0 ? (
        <div className={styles.results}>
          {results.map((result) => (
            <button
              key={result.id}
              type="button"
              onClick={() => {
                onAddPlace({
                  id: crypto.randomUUID(),
                  name: result.name,
                  lngLat: result.lngLat,
                });
                setResults([]);
                setQuery('');
              }}
            >
              <MapPin size={14} />
              <span>
                <strong>{result.name}</strong>
                <small>{result.address}</small>
              </span>
            </button>
          ))}
        </div>
      ) : null}

      <details className={styles.manualAdd}>
        <summary>手动输入坐标</summary>
        <input
          value={manualName}
          onChange={(event) => setManualName(event.target.value)}
          placeholder="地点名称"
        />
        <div className={styles.coordinateRow}>
          <input
            value={manualLng}
            onChange={(event) => setManualLng(event.target.value)}
            placeholder="经度"
          />
          <input
            value={manualLat}
            onChange={(event) => setManualLat(event.target.value)}
            placeholder="纬度"
          />
        </div>
        <Button onClick={addManualPlace}>
          <Plus size={15} />
          添加到路线
        </Button>
      </details>
    </>
  );
}

