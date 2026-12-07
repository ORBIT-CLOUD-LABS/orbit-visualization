import type { CampaignStatus } from '@/shared/campaign/campaignStatus';
import { Badge, type BadgeTone } from '@/shared/ui/Badge';

const STATUS_TONE: Record<CampaignStatus, BadgeTone> = {
  ACTIVE: 'info',
  PAUSED: 'pending',
  INACTIVE: 'neutral',
};

type CampaignStatusBadgeProps = {
  status: CampaignStatus;
};

export function CampaignStatusBadge({ status }: CampaignStatusBadgeProps) {
  return <Badge tone={STATUS_TONE[status]}>{status}</Badge>;
}
