import {
  buildCameraRail,
  sampleCameraRail,
} from './cameraRail';
import { sampleRoutePoint, type RouteSampler } from '../geo/routeSampler';
import type { LngLat } from '../../types';
import {
  calculateRouteSinuosity,
  clamp,
  createRouteReference,
  getMetersPerPixel,
  lngLatToLocalKm,
  localKmToLngLat,
  projectToRouteWindow,
  type RouteReference,
} from './routeProjection';
import {
  clampStationsToVehicleVisibility,
  createRoutePointAtFrame,
  limitCrossTrackChanges,
  smoothSeries,
} from './routeSmoothing';
import type {
  CreateFollowCameraPathOptions,
  FollowCameraPath,
} from './types';

/** 第一步先固定镜头朝向；后续如果要方向跟随，也应在这里做低通和死区。 */
export const FOLLOW_CAMERA_BEARING = 0;

function sampleWeightedCenter(
  sampler: RouteSampler,
  centerDistanceKm: number,
  backwardKm: number,
  forwardKm: number,
) {
  let lngSum = 0;
  let latSum = 0;
  let weightSum = 0;
  const sampleCount = 17;
  const maxRadiusKm = Math.max(backwardKm, forwardKm);

  for (let index = 0; index < sampleCount; index += 1) {
    // 后向/前向窗口不对称：略多看前方能减少相机拖尾感，但仍保持镜头连续。
    const ratio = index / (sampleCount - 1);
    const offsetKm = -backwardKm + (backwardKm + forwardKm) * ratio;
    const sampleDistanceKm = clamp(
      centerDistanceKm + offsetKm,
      0,
      sampler.totalDistanceKm,
    );
    const [lng, lat] = sampleRoutePoint(sampler, sampleDistanceKm)
      .geometry.coordinates as LngLat;
    const distanceWeight = 1 - Math.abs(offsetKm) / maxRadiusKm;
    const weight = Math.max(0.02, distanceWeight);

    lngSum += lng * weight;
    latSum += lat * weight;
    weightSum += weight;
  }

  return [lngSum / weightSum, latSum / weightSum] as LngLat;
}

/**
 * 车辆仍严格贴原始 OSRM 路线；这里单独生成一条低频相机中心线。
 * 弯路密集时窗口变大，避免每根小折线都牵动相机。
 */
export function createFollowCameraPath(
  sampler: RouteSampler,
  options: CreateFollowCameraPathOptions,
): FollowCameraPath | null {
  if (sampler.totalDistanceKm <= 0) {
    return null;
  }

  const {
    followZoom,
    viewportWidth,
    viewportHeight,
  } = options;
  const stationCount = clamp(
    options.stationCount ?? 384,
    120,
    600,
  );
  // 分段拟合的复杂度高于逐点平滑；低频轨道不需要最终输出那么密的采样。
  const railStationCount = clamp(
    Math.round(stationCount / 2),
    120,
    240,
  );
  const sinuosity = calculateRouteSinuosity(sampler);
  const referenceLatitude = sampler.coordinates[
    Math.floor(sampler.coordinates.length / 2)
  ][1];
  const metersPerPixel = getMetersPerPixel(referenceLatitude, followZoom);
  const shortSideKm =
    Math.min(viewportWidth, viewportHeight) * metersPerPixel / 1000;
  // 1.25 是车身可偏离中心的安全窗口；弯曲度最高再放大 35%。
  const smoothingSpanKm = Math.max(
    0.05,
    shortSideKm * 1.25 * (1 + (sinuosity - 1) * 0.22),
  );
  const backwardRatio = 0.34 + (sinuosity - 1) * 0.045;
  const forwardRatio = 0.48 + (sinuosity - 1) * 0.055;
  const backwardKm = smoothingSpanKm * backwardRatio;
  const forwardKm = smoothingSpanKm * forwardRatio;

  // 第一步仍用里程窗口生成粗略镜头点；第二步转换到路线坐标系再平滑横向量。
  const stationSpacingKm =
    sampler.totalDistanceKm / Math.max(1, railStationCount - 1);
  const reference: RouteReference = createRouteReference(sampler);
  const rawFrames = Array.from(
    { length: railStationCount },
    (_, index) => {
      const distanceKm =
        sampler.totalDistanceKm * (index / (railStationCount - 1));
      const weightedCenter = sampleWeightedCenter(
        sampler,
        distanceKm,
        backwardKm,
        forwardKm,
      );
      const projected = projectToRouteWindow(
        sampler,
        weightedCenter,
        distanceKm,
        backwardKm + forwardKm,
        reference,
      );

      return {
        distanceKm,
        alongKm: projected.distanceKm,
        crossTrackKm: projected.crossTrackKm,
      };
    },
  );

  // 横向偏移限制在车辆可见范围内；这比事后每帧硬修正更稳定。
  const maxCrossTrackKm = shortSideKm * 0.22;
  rawFrames.forEach((frame) => {
    frame.crossTrackKm = clamp(
      frame.crossTrackKm,
      -maxCrossTrackKm,
      maxCrossTrackKm,
    );
  });

  // 起点和终点直接贴路线，避免开场/收尾因为均值窗口而向内漂。
  rawFrames[0].alongKm = 0;
  rawFrames[0].crossTrackKm = 0;
  rawFrames[rawFrames.length - 1].alongKm = sampler.totalDistanceKm;
  rawFrames[rawFrames.length - 1].crossTrackKm = 0;

  // 沿路线推进量必须单调；局部投影跳到回头弯另一支时也不能让镜头倒退。
  let previousAlongKm = 0;
  rawFrames.forEach((frame, index) => {
    if (index === 0) {
      previousAlongKm = frame.alongKm;
      return;
    }

    if (index === rawFrames.length - 1) {
      frame.alongKm = sampler.totalDistanceKm;
      return;
    }

    const minimumAdvanceKm = stationSpacingKm * 0.08;
    frame.alongKm = clamp(
      Math.max(frame.alongKm, previousAlongKm + minimumAdvanceKm),
      0,
      sampler.totalDistanceKm,
    );
    previousAlongKm = frame.alongKm;
  });

  // 横向量单独低通。它承载“切弯”的幅度，但不承担路线前进方向。
  const crossTrackRadius = clamp(
    Math.round(smoothingSpanKm * 0.45 / stationSpacingKm),
    2,
    28,
  );
  const crossTrackValues = limitCrossTrackChanges(
    smoothSeries(
      rawFrames.map((frame) => frame.crossTrackKm),
      crossTrackRadius,
    ),
    Math.max(0.0015, smoothingSpanKm * 0.035),
  );

  const railSamples = rawFrames.map((frame, index) => {
    const centerlinePoint = createRoutePointAtFrame(
      sampler,
      frame.alongKm,
      crossTrackValues[index],
      reference,
    );

    return {
      distanceKm: frame.distanceKm,
      point: lngLatToLocalKm(centerlinePoint, reference),
      vehicle: lngLatToLocalKm(
        sampleRoutePoint(sampler, frame.distanceKm).geometry
          .coordinates as LngLat,
        reference,
      ),
    };
  });
  const cameraRail = buildCameraRail({
    samples: railSamples,
    shortSideKm,
    stationSpacingKm,
    totalDistanceKm: sampler.totalDistanceKm,
  });

  // 采样里程和车辆里程完全一致；分段轨道只决定镜头中心的空间位置。
  const stations = Array.from({ length: stationCount }, (_, index) => {
    const distanceKm = sampler.totalDistanceKm * (index / (stationCount - 1));
    const railPoint = sampleCameraRail(cameraRail, distanceKm);

    return {
      distanceKm,
      vehicleDistanceKm: distanceKm,
      center: localKmToLngLat(railPoint, reference),
    };
  });
  const visibleStations = clampStationsToVehicleVisibility({
    stations,
    sampler,
    shortSideKm,
    reference,
  });

  return {
    stations: visibleStations,
    totalDistanceKm: sampler.totalDistanceKm,
    zoom: followZoom,
    smoothingSpanKm,
    sinuosity,
  };
}
