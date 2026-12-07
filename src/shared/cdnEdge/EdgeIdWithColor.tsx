import { EMPTY_VALUE } from '@/shared/ui/emptyValue';

import { edgeColorOf, type EdgeColor } from './edgeColor';
import { EdgeColorSwatch } from './EdgeColorSwatch';

type EdgeIdWithColorProps = {
  /** 없으면 빈 값 기호를 보여 준다 */
  edgeId: string | null;
  /** 지도 마커와 같은 구분색. Edge 목록을 아직 받지 못했거나 목록에 없는 Edge 면 id 만 쓴다 */
  edgeColors: ReadonlyMap<string, EdgeColor>;
};

/** 차량에 배정된 Edge id 앞에 지도와 같은 구분색 네모를 붙인다 */
export function EdgeIdWithColor({ edgeId, edgeColors }: EdgeIdWithColorProps) {
  if (edgeId === null) {
    return EMPTY_VALUE;
  }
  const color = edgeColorOf(edgeColors, edgeId);
  return (
    <span className="inline-flex items-center gap-1.5">
      {color !== undefined && <EdgeColorSwatch color={color} />}
      {edgeId}
    </span>
  );
}
