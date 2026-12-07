import { useId, type ReactNode } from 'react';

import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';

type ExpandableMapCardProps = {
  title: string;
  description?: string;
  /** 넓게 펼쳤으면 true. 카드 폭은 배치하는 쪽이 정하고, 카드는 지도 높이만 늘린다 */
  isExpanded: boolean;
  onToggleExpanded: () => void;
  /** 본문이 오류 안내뿐이면 true. 펼쳐도 빈 자리가 남지 않도록 높이를 늘리지 않는다 */
  hasError: boolean;
  /** 지도나 그 자리를 채우는 로딩·오류 표시 */
  children: ReactNode;
  className?: string;
};

/** 모달 없이 같은 화면에서 지도를 크게 펼쳤다 접는 지도 카드 틀 */
export function ExpandableMapCard({
  title,
  description,
  isExpanded,
  onToggleExpanded,
  hasError,
  children,
  className,
}: ExpandableMapCardProps) {
  const mapAreaId = useId();

  return (
    <Card
      title={title}
      description={description}
      action={
        <Button
          variant="ghost"
          aria-expanded={isExpanded}
          aria-controls={mapAreaId}
          onClick={onToggleExpanded}
        >
          {isExpanded ? '작게 보기' : '크게 보기'}
        </Button>
      }
      className={cn('min-w-0 gap-3', className)}
    >
      <div
        id={mapAreaId}
        className={cn('flex flex-col', isExpanded && !hasError ? 'h-map-expanded' : 'flex-1')}
      >
        {children}
      </div>
    </Card>
  );
}
