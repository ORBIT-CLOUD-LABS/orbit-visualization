import { Badge } from '@/shared/ui/Badge';
import { KeyValue } from '@/shared/ui/KeyValue';

import type { CampaignRollout } from '../api/campaignSchemas';
import {
  formatRolloutAutoHalt,
  formatRolloutPromotion,
  formatRolloutSelection,
  formatRolloutStages,
} from '../lib/formatRollout';

type RolloutPolicySummaryProps = {
  /** 정책 없이 전체에 배포하는 캠페인이면 null */
  rollout: CampaignRollout | null;
};

/** 등록 때 고른 배포 방식. 카나리면 정책을 함께 보여 준다 */
export function RolloutPolicySummary({ rollout }: RolloutPolicySummaryProps) {
  return (
    <div className="flex flex-col gap-3 border-t border-line pt-5">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-base font-bold text-fg">배포 방식</h3>
        <Badge tone={rollout === null ? 'neutral' : 'info'}>
          {rollout === null ? '전체 배포' : '카나리'}
        </Badge>
        {rollout !== null && <span className="text-xs text-fg-muted">등록 때 고른 정책</span>}
      </div>
      {rollout !== null && (
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-4">
          <KeyValue label="선정 방식">{formatRolloutSelection(rollout)}</KeyValue>
          <KeyValue label="단계">{formatRolloutStages(rollout.stages)}</KeyValue>
          <KeyValue label="승격">{formatRolloutPromotion(rollout)}</KeyValue>
          <KeyValue label="자동 중단">{formatRolloutAutoHalt(rollout.autoHalt)}</KeyValue>
        </dl>
      )}
    </div>
  );
}
