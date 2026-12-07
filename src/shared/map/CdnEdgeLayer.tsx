import { useMemo, type ReactElement } from 'react';

import type { CdnEdgeStatus } from '@/shared/cdnEdge/cdnEdgeSchema';
import { EDGE_COLORS, edgeColorsById } from '@/shared/cdnEdge/edgeColor';

import { CdnEdgeMarker } from './CdnEdgeMarker';
import { MapPane } from './MapPane';

type CdnEdgeLayerProps = {
  /** 서버 설정 순서. 이 순서로 Edge 구분색을 정한다 */
  edges: readonly CdnEdgeStatus[];
  /** Edge 마다 마커 팝업 내용을 만든다. 없으면 팝업을 달지 않는다 */
  renderPopup?: (edge: CdnEdgeStatus) => ReactElement | undefined;
};

/** 모든 Edge 마커를 차량 위 pane 에 Edge 구분색으로 그린다 */
export function CdnEdgeLayer({ edges, renderPopup }: CdnEdgeLayerProps) {
  const colors = useMemo(() => edgeColorsById(edges), [edges]);

  return (
    <MapPane layer="edges">
      {edges.map((edge) => (
        <CdnEdgeMarker
          key={edge.edgeId}
          edge={edge}
          // 같은 목록으로 만든 색이라 늘 있다
          color={colors.get(edge.edgeId) ?? EDGE_COLORS[0]}
          popup={renderPopup?.(edge)}
        />
      ))}
    </MapPane>
  );
}
