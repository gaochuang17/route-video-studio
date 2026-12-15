import type { BasemapSource } from '../../../types';
import {
  BASEMAP_CATEGORY_NAMES,
  BASEMAP_SOURCE_OPTIONS,
  type BasemapCategory,
} from '../../../lib/basemaps';
import { isVectorBasemap } from '../../../lib/mapStyle';
import styles from './settingsControls.module.css';

const BASEMAP_CATEGORY_ORDER: BasemapCategory[] = [
  'satellite',
  'terrain',
  'vector-street',
  'raster-street',
  'specialty',
];

const BASEMAP_GROUPS = BASEMAP_CATEGORY_ORDER.map((category) => ({
  category,
  options: BASEMAP_SOURCE_OPTIONS.filter(
    (option) => option.category === category,
  ),
})).filter((group) => group.options.length > 0);

type BasemapFieldProps = {
  basemapSource: BasemapSource;
  showBasemapLabels: boolean;
  onBasemapSourceChange: (value: BasemapSource) => void;
  onShowBasemapLabelsChange: (value: boolean) => void;
};

export function BasemapField({
  basemapSource,
  showBasemapLabels,
  onBasemapSourceChange,
  onShowBasemapLabelsChange,
}: BasemapFieldProps) {
  const selectedBasemap = BASEMAP_SOURCE_OPTIONS.find(
    (option) => option.id === basemapSource,
  );
  const supportsBasemapLabelToggle = isVectorBasemap(basemapSource);

  return (
    <div className={styles.field}>
      <span className={styles.fieldHeading}>底图源</span>
      <select
        value={basemapSource}
        onChange={(event) =>
          onBasemapSourceChange(event.target.value as BasemapSource)
        }
        aria-label="底图源"
      >
        {BASEMAP_GROUPS.map((group) => (
          <optgroup
            key={group.category}
            label={BASEMAP_CATEGORY_NAMES[group.category]}
          >
            {group.options.map((option) => (
              <option key={option.id} value={option.id}>
                {option.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <small className={styles.fieldHint}>
        决定地图内容；当前数据来源：{selectedBasemap?.attribution ?? ''}。
      </small>
      <label
        className={styles.toggle}
        title={
          supportsBasemapLabelToggle
            ? '显示或隐藏矢量底图自带的地名和道路标注'
            : '栅格瓦片的标注已融入图片，不能单独开关'
        }
      >
        <input
          type="checkbox"
          checked={supportsBasemapLabelToggle ? showBasemapLabels : true}
          disabled={!supportsBasemapLabelToggle}
          onChange={(event) =>
            onShowBasemapLabelsChange(event.target.checked)
          }
        />
        显示底图标注
      </label>
    </div>
  );
}
