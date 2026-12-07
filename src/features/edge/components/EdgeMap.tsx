import { useCallback, useMemo } from 'react';

import type { CdnEdgeStatus } from '@/shared/cdnEdge/cdnEdgeSchema';
import { BaseMap } from '@/shared/map/BaseMap';
import { CdnEdgeLayer } from '@/shared/map/CdnEdgeLayer';
import { computeMapBounds } from '@/shared/map/computeMapBounds';
import { edgeLegendItems } from '@/shared/map/edgeLegendItems';
import { FitBoundsOnce } from '@/shared/map/FitBoundsOnce';
import type { LatLng } from '@/shared/map/latLng';
import { MapEmptyNotice } from '@/shared/map/MapEmptyNotice';
import { MapLegend, type MapLegendItem } from '@/shared/map/MapLegend';

import { EdgeMarkerPopup } from './EdgeMarkerPopup';

// 장애는 마커 색이 아니라 라벨로 알리므로 라벨 견본을 보여 준다 (CdnEdgeMarker)
const UNHEALTHY_LEGEND_ITEM: MapLegendItem = {
  id: 'edge-unhealthy',
  label: '장애 Edge',
  swatches: [{ shape: 'text', text: '이름 (장애)', colorClass: 'font-medium text-danger' }],
};

function renderEdgePopup(edge: CdnEdgeStatus) {
  return <EdgeMarkerPopup edge={edge} />;
}

type EdgeMapProps = {
  edges: readonly CdnEdgeStatus[];
};

/** Edge 대표 좌표를 그리는 Leaflet 지도. 처음 받은 Edge 가 모두 보이게 한 번 맞춘다 */
export function EdgeMap({ edges }: EdgeMapProps) {
  const legendItems = useMemo(
    () => [...edgeLegendItems(edges, { withVehicle: false }), UNHEALTHY_LEGEND_ITEM],
    [edges],
  );
  const getBounds = useCallback(
    () => computeMapBounds(edges.map((edge): LatLng => [edge.latitude, edge.longitude])),
    [edges],
  );

  return (
    <BaseMap
      className="min-h-52.5 flex-1"
      tileErrorMessage="지도를 불러오지 못했습니다. Edge 목록은 그대로 볼 수 있습니다."
      overlay={
        <>
          {edges.length === 0 && <MapEmptyNotice>등록된 CDN Edge가 없습니다</MapEmptyNotice>}
          <MapLegend items={legendItems} className="absolute bottom-3 left-3 z-1000" />
        </>
      }
    >
      {/* Edge 가 처음 생겼을 때 한 번만 맞춘다. 이후 잠깐 비었다 돌아와도 사용자가 옮긴 화면을 유지한다 */}
      <FitBoundsOnce getBounds={getBounds} />
      <CdnEdgeLayer edges={edges} renderPopup={renderEdgePopup} />
    </BaseMap>
  );
}
