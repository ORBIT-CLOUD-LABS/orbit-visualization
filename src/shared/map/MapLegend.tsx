import { cn } from '@/shared/lib/cn';

const SHAPE_CLASS = {
  /** Edge 마커 */
  square: 'size-2',
  /** 차량 마커 */
  dot: 'size-2 rounded-full',
} as const;

/** 항목 이름 앞에 그리는 견본. 마커 모양이거나, 라벨 같은 글자 견본이다 */
export type MapLegendSwatch =
  | {
      shape: keyof typeof SHAPE_CLASS;
      /** 색 클래스 (bg-*, ring-* 등) */
      colorClass: string;
    }
  | {
      shape: 'text';
      text: string;
      /** 글자 색 클래스 (text-*) */
      colorClass: string;
    };

export type MapLegendItem = {
  /** 항목 key. Edge 이름은 겹칠 수 있으므로 label 과 따로 둔다 */
  id: string;
  label: string;
  swatches: readonly MapLegendSwatch[];
};

type MapLegendProps = {
  items: readonly MapLegendItem[];
  className?: string;
};

function Swatch({ swatch }: { swatch: MapLegendSwatch }) {
  if (swatch.shape === 'text') {
    return <span className={swatch.colorClass}>{swatch.text}</span>;
  }
  return <span className={cn(SHAPE_CLASS[swatch.shape], swatch.colorClass)} />;
}

/** 지도 마커 모양·색 범례. 견본은 화면 읽기 도구에 숨기고 항목 이름만 읽게 한다 */
export function MapLegend({ items, className }: MapLegendProps) {
  return (
    <ul
      aria-label="지도 범례"
      className={cn(
        'flex flex-wrap items-center gap-3 rounded-sm bg-surface px-2.5 py-1.5 text-2xs text-fg-muted',
        className,
      )}
    >
      {items.map((item) => (
        <li key={item.id} className="flex items-center gap-1.5">
          {item.swatches.length > 0 && (
            <span aria-hidden="true" className="flex items-center gap-0.5">
              {item.swatches.map((swatch, index) => (
                // 견본 순서는 항목마다 고정이라 순서를 key 로 쓴다
                // eslint-disable-next-line react/no-array-index-key
                <Swatch key={index} swatch={swatch} />
              ))}
            </span>
          )}
          {item.label}
        </li>
      ))}
    </ul>
  );
}
