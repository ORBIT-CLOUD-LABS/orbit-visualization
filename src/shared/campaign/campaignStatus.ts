import { z } from 'zod';

// 서버 CampaignStatus. PAUSED 는 관리자가 멈추거나 카나리 자동 중단이 멈춘 캠페인이다
export const CAMPAIGN_STATUSES = ['ACTIVE', 'PAUSED', 'INACTIVE'] as const;

export const campaignStatusSchema = z.enum(CAMPAIGN_STATUSES);

export type CampaignStatus = z.output<typeof campaignStatusSchema>;
