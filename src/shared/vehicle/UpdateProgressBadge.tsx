import { Badge, type BadgeTone } from '@/shared/ui/Badge';
import { EMPTY_VALUE } from '@/shared/ui/emptyValue';

import type { UpdateProgress } from './updateProgress';

const PROGRESS_BADGE: Record<UpdateProgress, { tone: BadgeTone; label: string }> = {
  DOWNLOADING: { tone: 'info', label: '다운로드 중' },
  INSTALLING: { tone: 'pending', label: '설치 중' },
  IDLE: { tone: 'neutral', label: '대기' },
};

type UpdateProgressBadgeProps = {
  progress: UpdateProgress | null;
  /** 받거나 설치하는 중인 캠페인. 업데이트 중일 때만 배지 옆에 보여 준다 */
  campaignId: number | null;
  /** 캠페인 번호 앞에 붙일 말. 없으면 "#7", "캠페인" 이면 "캠페인 #7" */
  campaignPrefix?: string;
};

/** 차량의 업데이트 진행 상태. 알 수 없으면 빈 값 기호 */
export function UpdateProgressBadge({
  progress,
  campaignId,
  campaignPrefix,
}: UpdateProgressBadgeProps) {
  if (progress === null) {
    return EMPTY_VALUE;
  }
  const { tone, label } = PROGRESS_BADGE[progress];
  const showsCampaign = progress !== 'IDLE' && campaignId !== null;

  return (
    <span className="inline-flex items-center gap-2">
      {/* 차량 상세처럼 고정폭 글꼴 칸에 들어가도 배지는 다른 배지와 같은 글꼴로 그린다 */}
      <Badge tone={tone} className="font-sans">
        {label}
      </Badge>
      {showsCampaign && (
        <span className="font-mono">
          {campaignPrefix === undefined ? `#${campaignId}` : `${campaignPrefix} #${campaignId}`}
        </span>
      )}
    </span>
  );
}
