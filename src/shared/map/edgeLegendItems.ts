import type { CdnEdgeStatus } from '@/shared/cdnEdge/cdnEdgeSchema';
import { EDGE_COLOR_BG_CLASS, EDGE_COLORS, edgeColorsById } from '@/shared/cdnEdge/edgeColor';

import type { MapLegendItem } from './MapLegend';

/**
 * Edge 마다 구분색 견본을 단 범례 항목. 이름은 Edge 이름이다.
 * withVehicle 이면 Edge 네모 옆에 같은 색 차량 원을 붙여, 그 색 차량이 이 Edge 에 배정됐다는 것을 보여 준다
 */
export function edgeLegendItems(
  edges: readonly CdnEdgeStatus[],
  { withVehicle }: { withVehicle: boolean },
): MapLegendItem[] {
  const colors = edgeColorsById(edges);
  return edges.map((edge) => {
    // 같은 목록으로 만든 색이라 늘 있다
    const colorClass = EDGE_COLOR_BG_CLASS[colors.get(edge.edgeId) ?? EDGE_COLORS[0]];
    return {
      label: edge.name,
      swatches: withVehicle
        ? [
            { shape: 'square', colorClass },
            { shape: 'dot', colorClass },
          ]
        : [{ shape: 'square', colorClass }],
    };
  });
}
