import { sampleRoutePoint } from '../geo/routeSampler';
import type { LngLat } from '../../types';
import type { RouteSampler } from '../geo/routeSampler';
import {
  clamp,
  findCoordinateIndex,
  lngLatToLocalKm,
  localKmToLngLat,
  type RouteReference,
} from './routeProjection';
import type { FollowCameraPath } from './types';

/** 主体安全窗口：预夹取和最终兜底共同保持约 22% 短边余量。 */
const CAMERA_VISIBILITY_PRE_RATIO = 0.14;
const CAMERA_VISIBILITY_FINAL_RATIO = 0.16;

export function smoothSeries(values: number[], radius: number) {
  let current = values;

  // 两次小窗口居中平均近似高斯低通；居中处理不引入镜头滞后。
  for (let pass = 0; pass < 2; pass += 1) {
    current = current.map((_, index) => {
      // 起终点保留贴路线状态，防止端点被邻近弯道的横向偏移带偏。
      if (index === 0 || index === current.length - 1) {
        return current[index];
      }

      const start = Math.max(0, index - radius);
      const end = Math.min(current.length - 1, index + radius);
      let sum = 0;
      for (let sampleIndex = start; sampleIndex <= end; sampleIndex += 1) {
        sum += current[sampleIndex];
      }
      return sum / (end - start + 1);
    });
  }

  return current;
}

/** 平滑后仍限制相邻横向位移的变化量，去掉残留的高频摆动。 */
export function limitCrossTrackChanges(values: number[], maxStepKm: number) {
  const limited = [...values];

  for (let index = 1; index < limited.length; index += 1) {
    limited[index] = clamp(
      limited[index],
      limited[index - 1] - maxStepKm,
      limited[index - 1] + maxStepKm,
    );
  }

  return limited;
}

/** 把“沿路线里程 + 横向偏移”还原回经纬度；还原时使用同一段路线切线。 */
export function createRoutePointAtFrame(
  sampler: RouteSampler,
  distanceKm: number,
  crossTrackKm: number,
  reference: RouteReference,
): LngLat {
  const segmentIndex = findCoordinateIndex(sampler, distanceKm);
  const segmentDistance =
    sampler.cumulativeDistances[segmentIndex + 1] -
    sampler.cumulativeDistances[segmentIndex];
  const ratio = segmentDistance > 0
    ? clamp(
      (distanceKm - sampler.cumulativeDistances[segmentIndex]) /
        segmentDistance,
      0,
      1,
    )
    : 0;
  const start = lngLatToLocalKm(sampler.coordinates[segmentIndex], reference);
  const end = lngLatToLocalKm(
    sampler.coordinates[segmentIndex + 1],
    reference,
  );
  const baseX = start.x + (end.x - start.x) * ratio;
  const baseY = start.y + (end.y - start.y) * ratio;
  const tangentLength = Math.hypot(end.x - start.x, end.y - start.y);

  if (Math.abs(crossTrackKm) <= 0.000001 || tangentLength <= 0) {
    return localKmToLngLat({ x: baseX, y: baseY }, reference);
  }

  const tangentX = (end.x - start.x) / tangentLength;
  const tangentY = (end.y - start.y) / tangentLength;
  // x 向东、y 向北时，(-y, x) 是路线左侧法线；投影函数使用同一个符号约定。
  const normalX = -tangentY;
  const normalY = tangentX;

  return localKmToLngLat(
    {
      x: baseX + normalX * crossTrackKm,
      y: baseY + normalY * crossTrackKm,
    },
    reference,
  );
}

function clampCenterTowardVehicle(input: {
  center: LngLat;
  vehicle: LngLat;
  maxOffsetKm: number;
  reference: RouteReference;
}): LngLat {
  const center = lngLatToLocalKm(input.center, input.reference);
  const vehicle = lngLatToLocalKm(input.vehicle, input.reference);
  const offsetX = vehicle.x - center.x;
  const offsetY = vehicle.y - center.y;
  const offsetKm = Math.hypot(offsetX, offsetY);

  if (
    !Number.isFinite(offsetKm) ||
    offsetKm <= input.maxOffsetKm ||
    offsetKm <= 0
  ) {
    return input.center;
  }

  // 只把超出可视窗口的那一段拉回来，避免为了限位把正常镜头中心硬贴到车上。
  const correctionKm = offsetKm - input.maxOffsetKm;

  return localKmToLngLat(
    {
      x: center.x + offsetX * (correctionKm / offsetKm),
      y: center.y + offsetY * (correctionKm / offsetKm),
    },
    input.reference,
  );
}

/**
 * 在生成路径阶段完成主体可见性保护。
 * 这里使用局部等距坐标近似目标缩放下的像素偏移；
 * 预览和导出之后只读取最终站点，不再在渲染时做实时修正。
 */
export function clampStationsToVehicleVisibility(options: {
  stations: FollowCameraPath['stations'];
  sampler: RouteSampler;
  shortSideKm: number;
  reference: RouteReference;
}) {
  const { stations, sampler, shortSideKm, reference } = options;
  // 先用更紧的窗口约束，后续轻平滑和最终兜底仍留有安全余量。
  const preClampKm = shortSideKm * CAMERA_VISIBILITY_PRE_RATIO;
  const finalClampKm = shortSideKm * CAMERA_VISIBILITY_FINAL_RATIO;
  const safeStations = stations.map((station) => {
    const vehicle = sampleRoutePoint(sampler, station.vehicleDistanceKm)
      .geometry.coordinates as LngLat;

    return {
      distanceKm: station.distanceKm,
      vehicleDistanceKm: station.vehicleDistanceKm,
      center: clampCenterTowardVehicle({
        center: station.center,
        vehicle,
        maxOffsetKm: preClampKm,
        reference,
      }),
    };
  });

  // 限位本身可能产生小台阶；对 x/y 分量做两三站级的低通即可消平，不改变镜头节奏。
  const smoothingRadius = 2;
  const centerXValues = smoothSeries(
    safeStations.map((station) => lngLatToLocalKm(station.center, reference).x),
    smoothingRadius,
  );
  const centerYValues = smoothSeries(
    safeStations.map((station) => lngLatToLocalKm(station.center, reference).y),
    smoothingRadius,
  );

  // 最后逐站兜底，确保插值前的所有站点都满足“车辆不出画”。
  return safeStations.map((station, index) => {
    const smoothedCenter = localKmToLngLat(
      { x: centerXValues[index], y: centerYValues[index] },
      reference,
    );
    const vehicle = sampleRoutePoint(sampler, station.vehicleDistanceKm)
      .geometry.coordinates as LngLat;

    return {
      distanceKm: station.distanceKm,
      vehicleDistanceKm: station.vehicleDistanceKm,
      center: clampCenterTowardVehicle({
        center: smoothedCenter,
        vehicle,
        maxOffsetKm: finalClampKm,
        reference,
      }),
    };
  });
}
