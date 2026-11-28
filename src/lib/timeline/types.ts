export type TimelineSegmentKind = 'travel' | 'dwell';

export type TimelineStopInput = {
  placeId: string;
  distanceKm: number;
  /** 用户配置的站点停留；0 表示经过但不停留。 */
  pauseSeconds?: number;
};

export type CreateTimelineOptions = {
  durationSeconds: number;
  totalDistanceKm: number;
  stops: TimelineStopInput[];
  timingMode?: TimelineTimingMode;
  legDurationOverrides?: Record<string, number>;
};

export type TimelineTimingMode = 'auto' | 'manual';

export type TimelineSegment = {
  id: string;
  kind: TimelineSegmentKind;
  startSeconds: number;
  endSeconds: number;
  durationSeconds: number;
  /** 行驶段起止里程；停留段两个值相同。 */
  startDistanceKm: number;
  endDistanceKm: number;
  fromPlaceId?: string;
  toPlaceId?: string;
  /** 停留段对应的地点。 */
  placeId?: string;
  /** 固定总时长下，过长的停留会被等比压缩。 */
  requestedDurationSeconds?: number;
};

export type ItineraryTimeline = {
  durationSeconds: number;
  totalDistanceKm: number;
  requestedDwellSeconds: number;
  dwellSeconds: number;
  travelSeconds: number;
  timingMode: TimelineTimingMode;
  segments: TimelineSegment[];
};

export type TimelineSample = {
  elapsedSeconds: number;
  segmentId: string;
  segmentKind: TimelineSegmentKind;
  segmentProgress: number;
  routeDistanceKm: number;
  /** 0-1 的路线里程比例，兼容现有渲染和状态字段。 */
  travelProgress: number;
  isDwelling: boolean;
  activePlaceId?: string;
};

export type CameraZoomEasing =
  | 'linear'
  | 'smooth'
  | 'easeIn'
  | 'easeOut'
  | 'easeInOut'
  | 'hold';

export type CameraLngLat = { lng: number; lat: number };

export type CameraZoomKeyframe = {
  id: string;
  seconds: number;
  zoom: number;
  easing: CameraZoomEasing;
  /** 不设置时沿用当前镜头模式推导出的 pitch。 */
  pitch?: number;
  /** 不设置时沿用当前镜头模式推导出的 bearing。 */
  bearing?: number;
  /** 不设置时沿用当前镜头模式推导出的地图中心。 */
  center?: CameraLngLat;
};
