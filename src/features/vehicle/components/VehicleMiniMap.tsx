import { useCallback, useMemo } from 'react';
import { CircleMarker } from 'react-leaflet';

import type { CdnEdgeStatus } from '@/shared/cdnEdge/cdnEdgeSchema';
import { edgeColorsById } from '@/shared/cdnEdge/edgeColor';
import { BaseMap } from '@/shared/map/BaseMap';
import { CdnEdgeLayer } from '@/shared/map/CdnEdgeLayer';
import { computeMapBounds } from '@/shared/map/computeMapBounds';
import { vehicleMarkerStyle } from '@/shared/map/createMapPathStyles';
import { FitBoundsOnce } from '@/shared/map/FitBoundsOnce';
import type { LatLng } from '@/shared/map/latLng';
import { MapPane } from '@/shared/map/MapPane';
import { useMapPathStyles } from '@/shared/map/useMapPathStyles';
import type { UpdateResult } from '@/shared/vehicle/updateResult';

type VehicleMiniMapProps = {
  position: LatLng;
  /** 최근 업데이트 결과. 실패면 마커에 빨간 테두리를 두른다 */
  lastResult: UpdateResult | null;
  assignedEdgeId: string | null;
  /** 지도에 그릴 Edge. 받지 못했으면 빈 목록 */
  edges: readonly CdnEdgeStatus[];
  /** 가장 가까운 Edge. 차량·배정 Edge 와 함께 처음 화면에 담는다 */
  nearestEdgeId: string | null;
  /** Edge 를 받았거나 끝내 받지 못했으면 true. 이때 처음 한 번 범위를 맞춘다 */
  isReadyToFit: boolean;
};

function toLatLng(edge: CdnEdgeStatus): LatLng {
  return [edge.latitude, edge.longitude];
}

/** 차량 한 대의 마지막 위치와 Edge 를 그리는 작은 지도 */
export function VehicleMiniMap({
  position,
  lastResult,
  assignedEdgeId,
  edges,
  nearestEdgeId,
  isReadyToFit,
}: VehicleMiniMapProps) {
  const styles = useMapPathStyles();
  const edgeColors = useMemo(() => edgeColorsById(edges), [edges]);
  const assignedEdge = edges.find((edge) => edge.edgeId === assignedEdgeId);
  // 차량과 배정·가까운 Edge 가 모두 보이게 맞춘다. 먼 Edge 까지 담으면 차량 주변이 너무 작아진다
  const getBounds = useCallback(
    () =>
      computeMapBounds([
        position,
        ...edges
          .filter((edge) => edge === assignedEdge || edge.edgeId === nearestEdgeId)
          .map(toLatLng),
      ]),
    [position, edges, assignedEdge, nearestEdgeId],
  );

  return (
    <BaseMap className="h-50" tileErrorMessage="지도를 불러오지 못했습니다.">
      <FitBoundsOnce
        getBounds={isReadyToFit ? getBounds : null}
        // 위치가 바뀌거나, 받지 못했던 Edge 를 나중에 받으면 범위를 다시 맞춘다
        fitKey={`${position.join(',')}:${edges.length > 0 ? 'with-edges' : 'vehicle-only'}`}
      />
      <MapPane layer="vehicles">
        <CircleMarker
          center={position}
          radius={6}
          pathOptions={vehicleMarkerStyle(styles, edgeColors, assignedEdgeId, lastResult)}
          interactive={false}
        />
      </MapPane>
      <CdnEdgeLayer edges={edges} />
    </BaseMap>
  );
}
