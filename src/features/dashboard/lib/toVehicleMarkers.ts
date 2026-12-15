import type { LatLng } from '@/shared/map/latLng';
import type { UpdateProgress } from '@/shared/vehicle/updateProgress';
import type { UpdateResult } from '@/shared/vehicle/updateResult';

import type { VehicleStatus } from '../api/vehicleStatusSchema';

export type VehicleMarker = {
  vehicleId: string;
  position: LatLng;
  result: UpdateResult | null;
  updateProgress: UpdateProgress | null;
  /** 받거나 설치하는 중인 캠페인. 업데이트 중이 아니면 null */
  progressCampaignId: number | null;
  /** 위치를 보낸 시각 */
  locatedAt: string;
  assignedEdgeId: string | null;
  downloadedEdgeId: string | null;
};

export type VehicleMarkerCache = {
  /** 차량 상태 객체별로 만든 마커. 위치가 없으면 null 이다 */
  markers: WeakMap<VehicleStatus, VehicleMarker | null>;
  /** 차량별 마지막 좌표 배열. 결과만 바뀌고 위치가 그대로면 같은 배열을 다시 쓴다 */
  positions: Map<string, LatLng>;
};

export function createVehicleMarkerCache(): VehicleMarkerCache {
  return { markers: new WeakMap(), positions: new Map() };
}

/** 이 차량의 좌표 배열. 지난번과 좌표가 같으면 그 배열을 그대로 돌려준다 */
function stablePosition(
  vehicleId: string,
  latitude: number,
  longitude: number,
  cache: VehicleMarkerCache,
): LatLng {
  const previous = cache.positions.get(vehicleId);
  if (previous !== undefined && previous[0] === latitude && previous[1] === longitude) {
    return previous;
  }
  const position: LatLng = [latitude, longitude];
  cache.positions.set(vehicleId, position);
  return position;
}

function toVehicleMarker(vehicle: VehicleStatus, cache: VehicleMarkerCache): VehicleMarker | null {
  if (vehicle.location === null) {
    return null;
  }
  return {
    vehicleId: vehicle.vehicleId,
    position: stablePosition(
      vehicle.vehicleId,
      vehicle.location.latitude,
      vehicle.location.longitude,
      cache,
    ),
    result: vehicle.lastResult,
    updateProgress: vehicle.updateProgress,
    progressCampaignId: vehicle.progressCampaignId,
    locatedAt: vehicle.location.updatedAt,
    assignedEdgeId: vehicle.assignedEdgeId,
    downloadedEdgeId: vehicle.downloadedEdgeId,
  };
}

/**
 * 위치를 보낸 차량만 지도 마커로 바꾼다. 순서는 받은 순서를 따른다.
 * SSE 변경분을 합쳐도 바뀌지 않은 차량은 같은 객체로 남으므로, cache 를 넘기면 그 차량의 마커를 그대로 재사용한다.
 * 결과만 바뀐 차량도 좌표 배열은 그대로 둔다. Leaflet 은 좌표 배열이 바뀌면 마커를 옮기고, 묶음 레이어는 그때마다 다시 묶는다.
 */
export function toVehicleMarkers(
  vehicles: readonly VehicleStatus[],
  cache: VehicleMarkerCache = createVehicleMarkerCache(),
): VehicleMarker[] {
  return vehicles.flatMap((vehicle) => {
    let marker = cache.markers.get(vehicle);
    if (marker === undefined) {
      marker = toVehicleMarker(vehicle, cache);
      cache.markers.set(vehicle, marker);
    }
    return marker === null ? [] : [marker];
  });
}
