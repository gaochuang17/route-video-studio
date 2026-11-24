import * as turf from '@turf/turf';
import type { Feature, LineString } from 'geojson';
import type { LngLat, Place, RouteLine } from '../types';

export type NearbyCity = {
  name: string;
  lngLat: LngLat;
};

/**
 * 静态参考城市池只承担“周边坐标”作用，不与用户行程站点混淆。
 * 后续接入逆地理编码后，这里可以替换成更大的区域数据集。
 */
const CITY_CANDIDATES: NearbyCity[] = [
  { name: '乌鲁木齐', lngLat: [87.6177, 43.7928] },
  { name: '昌吉', lngLat: [87.304, 44.0146] },
  { name: '五家渠', lngLat: [87.5431, 44.1674] },
  { name: '石河子', lngLat: [86.0229, 44.3057] },
  { name: '奎屯', lngLat: [84.9022, 44.4253] },
  { name: '乌苏', lngLat: [84.6856, 44.4306] },
  { name: '克拉玛依', lngLat: [84.8892, 45.5798] },
  { name: '塔城', lngLat: [82.9857, 46.7463] },
  { name: '阿勒泰', lngLat: [88.1396, 47.8484] },
  { name: '博乐', lngLat: [82.0748, 44.9033] },
  { name: '伊宁', lngLat: [81.2763, 43.9145] },
  { name: '阜康', lngLat: [87.9853, 44.1584] },
  { name: '吐鲁番', lngLat: [89.1895, 42.9501] },
  { name: '哈密', lngLat: [93.513, 42.8332] },
  { name: '库尔勒', lngLat: [86.1453, 41.7606] },
  { name: '轮台', lngLat: [84.2521, 41.7764] },
  { name: '库车', lngLat: [82.9621, 41.7168] },
  { name: '阿克苏', lngLat: [80.2634, 41.1672] },
  { name: '阿拉尔', lngLat: [81.2859, 40.5419] },
  { name: '喀什', lngLat: [75.9898, 39.4677] },
  { name: '阿图什', lngLat: [76.1683, 39.7161] },
  { name: '英吉沙', lngLat: [76.1749, 38.9286] },
  { name: '莎车', lngLat: [77.2456, 38.4122] },
  { name: '和田', lngLat: [79.9253, 37.1105] },
  { name: '若羌', lngLat: [88.1701, 39.0234] },
  { name: '且末', lngLat: [85.5286, 38.1456] },
  { name: '酒泉', lngLat: [98.4941, 39.7321] },
  { name: '嘉峪关', lngLat: [98.2773, 39.7865] },
  { name: '敦煌', lngLat: [94.6616, 40.1421] },
  { name: '格尔木', lngLat: [94.9029, 36.4023] },
  { name: '德令哈', lngLat: [97.3707, 37.3694] },
  { name: '拉萨', lngLat: [91.1146, 29.6486] },
];

const MAX_NEARBY_CITIES = 6;
const MIN_DISTANCE_FROM_STOP_KM = 45;

/**
 * 按扩大后的路线包围盒筛选，再按路线中心距离排序。
 * 参考城市距离任何用户站点过近时排除，避免同一坐标重复标注。
 */
export function selectNearbyCities(
  routeLine: RouteLine,
  places: Place[],
): NearbyCity[] {
  if (routeLine.geometry.coordinates.length < 2) {
    return [];
  }

  const bounds = turf.bbox(routeLine) as [
    number,
    number,
    number,
    number,
  ];
  const spanX = Math.max(0.12, bounds[2] - bounds[0]);
  const spanY = Math.max(0.12, bounds[3] - bounds[1]);
  const expandedBounds = [
    bounds[0] - spanX * 0.55,
    bounds[1] - spanY * 0.55,
    bounds[2] + spanX * 0.55,
    bounds[3] + spanY * 0.55,
  ] as const;
  const center = turf.center(routeLine);

  return CITY_CANDIDATES.filter((city) => {
    const [lng, lat] = city.lngLat;

    return (
      lng >= expandedBounds[0] &&
      lng <= expandedBounds[2] &&
      lat >= expandedBounds[1] &&
      lat <= expandedBounds[3]
    );
  })
    .filter((city) =>
      places.every(
        (place) =>
          turf.distance(
            turf.point(city.lngLat),
            turf.point(place.lngLat),
            { units: 'kilometers' },
          ) >= MIN_DISTANCE_FROM_STOP_KM,
      ),
    )
    .sort(
      (left, right) =>
        turf.distance(center, turf.point(left.lngLat), {
          units: 'kilometers',
        }) -
        turf.distance(center, turf.point(right.lngLat), {
          units: 'kilometers',
        }),
    )
    .slice(0, MAX_NEARBY_CITIES);
}

/** 供地图初始视野计算：路线和参考城市合并成一个包围盒。 */
export function createOverviewBounds(
  routeLine: Feature<LineString>,
  cities: NearbyCity[],
) {
  const routeBounds = turf.bbox(routeLine) as [
    number,
    number,
    number,
    number,
  ];

  return cities.reduce<[number, number, number, number]>(
    (bounds, city) => [
      Math.min(bounds[0], city.lngLat[0]),
      Math.min(bounds[1], city.lngLat[1]),
      Math.max(bounds[2], city.lngLat[0]),
      Math.max(bounds[3], city.lngLat[1]),
    ],
    routeBounds,
  );
}
