import { Cloud, Compass, MountainSnow, MapPinned } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import styles from './PreviewOptionsField.module.css';

type PreviewOption = {
  id: string;
  label: string;
  description: string;
  value: boolean;
  icon: LucideIcon;
  onChange: (value: boolean) => void;
};

type PreviewOptionsFieldProps = {
  showClouds: boolean;
  showNearbyCities: boolean;
  smoothCameraElevation: boolean;
  dwellCameraMotion: boolean;
  onShowCloudsChange: (value: boolean) => void;
  onShowNearbyCitiesChange: (value: boolean) => void;
  onSmoothCameraElevationChange: (value: boolean) => void;
  onDwellCameraMotionChange: (value: boolean) => void;
};

const PREVIEW_OPTIONS: Array<{
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
}> = [
  {
    id: 'smoothCameraElevation',
    label: '平稳相机高度',
    description: '3D 模式抑制地形起伏',
    icon: MountainSnow,
  },
  {
    id: 'dwellCameraMotion',
    label: '停留微动',
    description: '停留时加入镜头呼吸',
    icon: Compass,
  },
  {
    id: 'showClouds',
    label: '云层',
    description: '叠加流动云影',
    icon: Cloud,
  },
  {
    id: 'showNearbyCities',
    label: '周边城市',
    description: '显示路线附近城市',
    icon: MapPinned,
  },
];

export function PreviewOptionsField({
  showClouds,
  showNearbyCities,
  smoothCameraElevation,
  dwellCameraMotion,
  onShowCloudsChange,
  onShowNearbyCitiesChange,
  onSmoothCameraElevationChange,
  onDwellCameraMotionChange,
}: PreviewOptionsFieldProps) {
  const options: Record<string, PreviewOption> = {
    smoothCameraElevation: {
      ...PREVIEW_OPTIONS[0],
      value: smoothCameraElevation,
      onChange: onSmoothCameraElevationChange,
    },
    dwellCameraMotion: {
      ...PREVIEW_OPTIONS[1],
      value: dwellCameraMotion,
      onChange: onDwellCameraMotionChange,
    },
    showClouds: {
      ...PREVIEW_OPTIONS[2],
      value: showClouds,
      onChange: onShowCloudsChange,
    },
    showNearbyCities: {
      ...PREVIEW_OPTIONS[3],
      value: showNearbyCities,
      onChange: onShowNearbyCitiesChange,
    },
  };

  return (
    <div className={styles.options}>
      {PREVIEW_OPTIONS.map(({ id }) => {
        const option = options[id];
        const Icon = option.icon;

        return (
          <label
            key={id}
            className={option.value
              ? `${styles.option} ${styles.optionActive}`
              : styles.option}
          >
            <span className={styles.optionIcon} aria-hidden="true">
              <Icon size={14} />
            </span>
            <span className={styles.optionCopy}>
              <span className={styles.optionLabel}>{option.label}</span>
              <small className={styles.optionDescription}>
                {option.description}
              </small>
            </span>
            <input
              type="checkbox"
              checked={option.value}
              onChange={(event) => option.onChange(event.target.checked)}
            />
          </label>
        );
      })}
    </div>
  );
}
