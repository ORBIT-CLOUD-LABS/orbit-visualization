import { divIcon } from 'leaflet';
import { useMemo, type ReactElement } from 'react';
import { Marker, Tooltip } from 'react-leaflet';

import type { CdnEdgeStatus } from '@/shared/cdnEdge/cdnEdgeSchema';
import { EDGE_COLOR_BG_CLASS, type EdgeColor } from '@/shared/cdnEdge/edgeColor';
import { cn } from '@/shared/lib/cn';

import type { LatLng } from './latLng';
import { mapPaneName } from './MapPane';
import { MapPopup } from './MapPopup';

const EDGE_ICON_SIZE = 18;
// 차량 원 마커와 헷갈리지 않도록 네모로 그린다. 아이콘 요소에 붙어 leaflet 기본 divIcon 테두리·배경을 대신한다
const EDGE_ICON_CLASS = 'rounded-xs border-2 border-surface';

// leaflet.css 는 layer 밖이라 Tailwind 유틸리티보다 우선한다. 같은 요소의 색은 ! 로 덮는다
const EDGE_LABEL_CLASS = {
  healthy: 'font-sans text-2xs font-medium text-fg!',
  unhealthy: 'font-sans text-2xs font-medium text-danger!',
} as const;

function createEdgeIcon(name: string, color: EdgeColor) {
  // 아이콘 요소(role="button")의 이름은 내용에서 나오므로 화면에는 숨긴 이름을 넣는다
  const label = document.createElement('span');
  label.className = 'sr-only';
  label.textContent = `${name} Edge`;
  return divIcon({
    html: label,
    className: cn(EDGE_ICON_CLASS, EDGE_COLOR_BG_CLASS[color]),
    iconSize: [EDGE_ICON_SIZE, EDGE_ICON_SIZE],
  });
}

type CdnEdgeMarkerProps = {
  edge: CdnEdgeStatus;
  color: EdgeColor;
  /** 마커를 누르면 열 팝업 내용. 없으면 팝업을 달지 않고 누를 수도 없다 */
  popup?: ReactElement;
};

/** Edge 대표 좌표의 구분색 네모 마커와 이름 라벨. 장애면 라벨에 알린다 */
export function CdnEdgeMarker({ edge, color, popup }: CdnEdgeMarkerProps) {
  const health = edge.healthy ? 'healthy' : 'unhealthy';
  // 좌표 배열이 바뀌면 Leaflet 이 마커를 다시 놓으므로 좌표가 바뀔 때만 만든다
  const position = useMemo<LatLng>(
    () => [edge.latitude, edge.longitude],
    [edge.latitude, edge.longitude],
  );
  // 아이콘이 바뀌면 Leaflet 이 요소를 새로 만드므로 이름·색이 바뀔 때만 만든다
  const icon = useMemo(() => createEdgeIcon(edge.name, color), [edge.name, color]);
  const hasPopup = popup !== undefined;

  return (
    <Marker
      position={position}
      icon={icon}
      pane={mapPaneName('edges')}
      interactive={hasPopup}
      keyboard={hasPopup}
    >
      {/* Leaflet 은 툴팁 className 을 처음에만 붙이므로 상태가 바뀌면 툴팁만 새로 만든다.
          차량 묶음 아이콘에 가리지 않게 기본 툴팁 pane 에 둔다 (MapPopup 참고) */}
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
      {hasPopup && <MapPopup>{popup}</MapPopup>}
    </Marker>
  );
}
