import type { PathOptions } from 'leaflet';
import { useMemo, type ReactElement } from 'react';
import { CircleMarker, Tooltip } from 'react-leaflet';

import type { CdnEdgeStatus } from '@/shared/cdnEdge/cdnEdgeSchema';

import type { LatLng } from './latLng';
import { MapPopup } from './MapPopup';

// leaflet.css 는 layer 밖이라 Tailwind 유틸리티보다 우선한다. 같은 요소의 색은 ! 로 덮는다
const EDGE_LABEL_CLASS = {
  healthy: 'font-sans text-2xs font-medium text-fg!',
  unhealthy: 'font-sans text-2xs font-medium text-danger!',
} as const;

type CdnEdgeMarkerProps = {
  edge: CdnEdgeStatus;
  pathStyles: Record<'healthy' | 'unhealthy', PathOptions>;
  /** 마커를 누르면 열 팝업 내용. 없으면 팝업을 달지 않는다 */
  popup?: ReactElement;
};

/** Edge 대표 좌표의 원 마커와 이름 라벨. 장애면 라벨에 알린다 */
export function CdnEdgeMarker({ edge, pathStyles, popup }: CdnEdgeMarkerProps) {
  const health = edge.healthy ? 'healthy' : 'unhealthy';
  // 좌표 배열이 바뀌면 Leaflet 이 마커를 다시 놓으므로 좌표가 바뀔 때만 만든다
  const position = useMemo<LatLng>(
    () => [edge.latitude, edge.longitude],
    [edge.latitude, edge.longitude],
  );

  return (
    <CircleMarker center={position} radius={9} pathOptions={pathStyles[health]}>
      {/* Leaflet 은 툴팁 className 을 처음에만 붙이므로 상태가 바뀌면 툴팁만 새로 만든다.
          감싼 MapPane 의 pane 을 물려받지 않도록 기본 툴팁 pane 에 둬 차량 묶음 아이콘에 가리지 않게 한다 */}
      <Tooltip
        key={health}
        pane="tooltipPane"
        permanent
        direction="bottom"
        offset={[0, 10]}
        className={EDGE_LABEL_CLASS[health]}
      >
        {edge.healthy ? edge.name : `${edge.name} (장애)`}
      </Tooltip>
      {popup !== undefined && <MapPopup>{popup}</MapPopup>}
    </CircleMarker>
  );
}
