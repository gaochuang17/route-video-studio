import type { CameraMode } from '../types';

export type CameraModeOption = {
  id: CameraMode;
  name: string;
  description: string;
};

/** 镜头模式与视角模式分离；这里只描述相机的取景行为。 */
export const CAMERA_MODE_OPTIONS: CameraModeOption[] = [
  {
    id: 'overview',
    name: '全景跟随',
    description: '完整展示整条路线，车辆按进度推进。',
  },
  {
    id: 'follow',
    name: '位置跟随',
    description: '相机贴近当前位置，随路线方向移动。',
  },
  {
    id: 'cinematic',
    name: '电影模式',
    description: '先跟随位置，到达终点后缓慢拉远到全貌。',
  },
];

export const DEFAULT_CAMERA_MODE: CameraMode = 'overview';

export function getCameraModeName(mode: CameraMode) {
  return (
    CAMERA_MODE_OPTIONS.find((option) => option.id === mode)?.name ?? ''
  );
}
