import type { PathOptions } from 'leaflet';

import type { EdgeColor } from '@/shared/cdnEdge/edgeColor';
import type { UpdateResult } from '@/shared/vehicle/updateResult';

/** 차량 마커 채움색. 배정 Edge 의 구분색이고, 배정 Edge 가 없으면 unassigned */
export type VehicleMarkerColor = EdgeColor | 'unassigned';

/** normal: 테두리 없음(흰 외곽선), failed: 최근 업데이트가 실패해 빨간 테두리 */
type VehicleMarkerState = 'normal' | 'failed';

export type MapPathStyles = {
  vehicle: Record<VehicleMarkerColor, Record<VehicleMarkerState, PathOptions>>;
};

/** 색 토큰 이름(`--color-*` 의 `*`)을 실제 색 값으로 바꾼다 */
export type TokenColorReader = (token: string) => string;

/** 문서에 적용된 `@theme` 색 토큰을 읽는다 */
export const readDocumentTokenColor: TokenColorReader = (token) =>
  getComputedStyle(document.documentElement).getPropertyValue(`--color-${token}`).trim();

/**
 * Leaflet 도형 스타일. Leaflet 은 색을 SVG 속성으로 넣고 className 은 처음 만들 때만 붙이므로,
 * 토큰 색을 값으로 넘겨야 결과가 바뀌었을 때 setStyle 로 마커를 다시 만들지 않고 색만 바꾼다
 */
export function createMapPathStyles(color: TokenColorReader): MapPathStyles {
  const vehicle = (fillToken: string): Record<VehicleMarkerState, PathOptions> => {
    const fill = { fillColor: color(fillToken), fillOpacity: 1 };
    return {
      normal: { ...fill, color: color('surface'), weight: 1 },
      failed: { ...fill, color: color('danger'), weight: 2 },
    };
  };
  return {
    vehicle: {
      'edge-1': vehicle('edge-1'),
      'edge-2': vehicle('edge-2'),
      'edge-3': vehicle('edge-3'),
      'edge-4': vehicle('edge-4'),
      'edge-5': vehicle('edge-5'),
      'edge-6': vehicle('edge-6'),
      unassigned: vehicle('neutral'),
    },
  };
}

/**
 * 차량 마커 스타일. 배정 Edge 의 구분색으로 채우고, 최근 업데이트가 실패했으면 빨간 테두리를 두른다.
 * 배정 Edge 가 없거나 지도에 없는 Edge(설정에서 빠진 Edge 등)면 회색이다
 */
export function vehicleMarkerStyle(
  styles: MapPathStyles,
  edgeColors: ReadonlyMap<string, EdgeColor>,
  assignedEdgeId: string | null,
  result: UpdateResult | null,
): PathOptions {
  const fill = assignedEdgeId === null ? undefined : edgeColors.get(assignedEdgeId);
  return styles.vehicle[fill ?? 'unassigned'][result === 'FAILED' ? 'failed' : 'normal'];
}
