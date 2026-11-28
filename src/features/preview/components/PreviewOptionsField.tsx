import settingsStyles from '../../styling/components/settingsControls.module.css';
import styles from './PreviewOptionsField.module.css';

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
  return (
    <>
      <div className={styles.options}>
        <label className={settingsStyles.toggle}>
          <input
            type="checkbox"
            checked={showClouds}
            onChange={(event) => onShowCloudsChange(event.target.checked)}
          />
          云层
        </label>

        <label className={settingsStyles.toggle}>
          <input
            type="checkbox"
            checked={showNearbyCities}
            onChange={(event) => onShowNearbyCitiesChange(event.target.checked)}
          />
          周边城市
        </label>

        <label className={settingsStyles.toggle}>
          <input
            type="checkbox"
            checked={smoothCameraElevation}
            onChange={(event) =>
              onSmoothCameraElevationChange(event.target.checked)
            }
          />
          平稳相机高度
        </label>

        <label className={settingsStyles.toggle}>
          <input
            type="checkbox"
            checked={dwellCameraMotion}
            onChange={(event) => onDwellCameraMotionChange(event.target.checked)}
          />
          停留微动
        </label>
      </div>

      {smoothCameraElevation ? (
        <small className={settingsStyles.fieldHint}>
          3D 模式下用平滑高程替代地形逐帧抬升，减少山脊引起的上下起伏。
        </small>
      ) : null}

      {dwellCameraMotion ? (
        <small className={settingsStyles.fieldHint}>
          停留段加入确定性的 zoom、方位和俯仰微动；预览与导出结果一致。
        </small>
      ) : null}
    </>
  );
}
