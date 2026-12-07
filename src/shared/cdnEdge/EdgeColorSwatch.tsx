import { cn } from '@/shared/lib/cn';

import { EDGE_COLOR_BG_CLASS, type EdgeColor } from './edgeColor';

type EdgeColorSwatchProps = {
  color: EdgeColor;
  className?: string;
};

/** 지도의 Edge·차량 마커와 같은 구분색 네모. 옆에 Edge 이름이나 id 를 함께 쓰므로 화면 읽기 도구에는 숨긴다 */
export function EdgeColorSwatch({ color, className }: EdgeColorSwatchProps) {
  return (
    <span
      aria-hidden="true"
      data-edge-color={color}
      className={cn('size-2.5 shrink-0 rounded-xs', EDGE_COLOR_BG_CLASS[color], className)}
    />
  );
}
