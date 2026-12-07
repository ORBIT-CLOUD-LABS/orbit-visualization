import { useCallback, useMemo } from 'react';
import { CircleMarker } from 'react-leaflet';

import type { CdnEdgeStatus } from '@/shared/cdnEdge/cdnEdgeSchema';
import { edgeColorsById } from '@/shared/cdnEdge/edgeColor';
import { cn } from '@/shared/lib/cn';
import { BaseMap } from '@/shared/map/BaseMap';
import { CdnEdgeLayer } from '@/shared/map/CdnEdgeLayer';
import { computeMapBounds } from '@/shared/map/computeMapBounds';
import { vehicleMarkerStyle } from '@/shared/map/createMapPathStyles';
import { edgeLegendItems } from '@/shared/map/edgeLegendItems';
import { FitBoundsOnce } from '@/shared/map/FitBoundsOnce';
import type { LatLng } from '@/shared/map/latLng';
import { MapEmptyNotice } from '@/shared/map/MapEmptyNotice';
import { MapLegend, type MapLegendItem } from '@/shared/map/MapLegend';
import { MapPane } from '@/shared/map/MapPane';
import { MapPopup } from '@/shared/map/MapPopup';
import { MarkerClusterLayer } from '@/shared/map/MarkerClusterLayer';
import { useMapPathStyles } from '@/shared/map/useMapPathStyles';
import { TONE_CLASS } from '@/shared/ui/toneClass';

import type { VehicleMarker } from '../lib/toVehicleMarkers';

import { VehicleMarkerPopup } from './VehicleMarkerPopup';

// Edge 별 항목 뒤에 붙인다. 지도 마커와 같은 색·테두리로 그린다 (createMapPathStyles)
const VEHICLE_LEGEND_ITEMS: readonly MapLegendItem[] = [
  {
    id: 'vehicle-unassigned',
    label: '미배정 차량',
    swatches: [{ shape: 'dot', colorClass: TONE_CLASS.neutral.dot }],
  },
  {
    id: 'vehicle-failed',
    label: '업데이트 실패',
    swatches: [{ shape: 'dot', colorClass: cn(TONE_CLASS.neutral.dot, 'ring-2 ring-danger') }],
  },
];

function formatClusterLabel(count: number) {
  return `차량 ${count}대`;
}

type VehicleMapProps = {
  markers: readonly VehicleMarker[];
  edges: readonly CdnEdgeStatus[];
  /** 차량과 Edge 를 다 받았으면 true. 이때 처음 한 번 모든 마커가 보이게 맞춘다 */
  isReadyToFit: boolean;
};

/** 차량 마지막 위치와 Edge 대표 좌표를 그리는 Leaflet 지도 */
export function VehicleMap({ markers, edges, isReadyToFit }: VehicleMapProps) {
  const styles = useMapPathStyles();
  const edgeColors = useMemo(() => edgeColorsById(edges), [edges]);
  const legendItems = useMemo(
    () => [...edgeLegendItems(edges, { withVehicle: true }), ...VEHICLE_LEGEND_ITEMS],
    [edges],
  );
  const getBounds = useCallback(
    () =>
      computeMapBounds([
        ...markers.map((marker) => marker.position),
        ...edges.map((edge): LatLng => [edge.latitude, edge.longitude]),
      ]),
    [markers, edges],
  );

  return (
    <BaseMap
      className="min-h-52.5 flex-1"
      // 차량이 수천 대여도 SVG 요소를 대수만큼 만들지 않도록 차량 점을 Canvas 에 그린다
      preferCanvas
      tileErrorMessage="지도를 불러오지 못했습니다. 차량 목록은 그대로 볼 수 있습니다."
      overlay={
        <>
          {markers.length === 0 && <MapEmptyNotice>위치를 보낸 차량이 없습니다</MapEmptyNotice>}
          <MapLegend items={legendItems} className="absolute bottom-3 left-3 z-1000" />
        </>
      }
    >
      <FitBoundsOnce getBounds={isReadyToFit ? getBounds : null} />
      <MapPane layer="vehicles">
        <MarkerClusterLayer
          clusterLabel={formatClusterLabel}
          trailingColor={styles.vehicle.unassigned.normal.fillColor}
        >
          {markers.map((marker) => (
            <CircleMarker
              key={marker.vehicleId}
              center={marker.position}
              radius={4}
              pathOptions={vehicleMarkerStyle(
                styles,
                edgeColors,
                marker.assignedEdgeId,
                marker.result,
              )}
            >
              <MapPopup>
                <VehicleMarkerPopup marker={marker} edgeColors={edgeColors} />
              </MapPopup>
            </CircleMarker>
          ))}
        </MarkerClusterLayer>
      </MapPane>
      <CdnEdgeLayer edges={edges} />
    </BaseMap>
  );
}
