import { CAMPAIGN_STATUSES } from '@/shared/campaign/campaignStatus';
import { StatCard } from '@/shared/ui/StatCard';

import type { CampaignSummary } from '../api/campaignSchemas';

type CampaignStatsProps = {
  campaigns: readonly CampaignSummary[];
};

export function CampaignStats({ campaigns }: CampaignStatsProps) {
  const modelCount = new Set(campaigns.map(({ model }) => model)).size;

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
      <StatCard label="전체 캠페인" value={campaigns.length} />
      {CAMPAIGN_STATUSES.map((status) => (
        <StatCard
          key={status}
          label={status}
          value={campaigns.filter((campaign) => campaign.status === status).length}
        />
      ))}
      <StatCard label="차종" value={modelCount} />
    </div>
  );
}
