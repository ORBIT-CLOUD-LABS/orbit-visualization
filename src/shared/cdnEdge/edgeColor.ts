import type { CdnEdgeStatus } from './cdnEdgeSchema';

/** Edge 구분색 토큰 이름. index.css 의 `--color-edge-*`, Figma 의 `Color/edge/*` 와 같다 */
export const EDGE_COLORS = ['edge-1', 'edge-2', 'edge-3', 'edge-4', 'edge-5', 'edge-6'] as const;

export type EdgeColor = (typeof EDGE_COLORS)[number];

/** Edge 구분색 배경 클래스. Tailwind 가 소스에서 찾도록 전체 이름을 적어 둔다 */
export const EDGE_COLOR_BG_CLASS: Record<EdgeColor, string> = {
  'edge-1': 'bg-edge-1',
  'edge-2': 'bg-edge-2',
  'edge-3': 'bg-edge-3',
  'edge-4': 'bg-edge-4',
  'edge-5': 'bg-edge-5',
  'edge-6': 'bg-edge-6',
};

function edgeColorAt(index: number): EdgeColor {
  return EDGE_COLORS[index % EDGE_COLORS.length] ?? EDGE_COLORS[0];
}

/**
 * Edge 마다 구분색을 정해 받은 순서대로 돌려준다. 서버가 주는 설정 순서대로 첫 색부터 쓰고,
 * 색보다 Edge 가 많으면 처음 색부터 다시 쓴다. Edge 목록은 배포 전에 정해 두므로 화면이 달라도 같은 Edge 는 같은 색이다
 */
export function withEdgeColors(
  edges: readonly CdnEdgeStatus[],
): { edge: CdnEdgeStatus; color: EdgeColor }[] {
  return edges.map((edge, index) => ({ edge, color: edgeColorAt(index) }));
}

/** edgeId 로 구분색을 찾는다. 차량의 배정 Edge 처럼 목록 밖에서 찾을 때 쓴다. 목록에 없는 Edge 는 색이 없다 */
export function edgeColorsById(edges: readonly CdnEdgeStatus[]): ReadonlyMap<string, EdgeColor> {
  return new Map(withEdgeColors(edges).map(({ edge, color }) => [edge.edgeId, color]));
}

/** 없을 수도 있는 edgeId(차량의 배정 Edge 등)의 구분색. edgeId 가 없거나 목록에 없는 Edge 면 undefined */
export function edgeColorOf(
  edgeColors: ReadonlyMap<string, EdgeColor>,
  edgeId: string | null,
): EdgeColor | undefined {
  return edgeId === null ? undefined : edgeColors.get(edgeId);
}
