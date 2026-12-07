import { httpClient } from '@/shared/api/httpClient';
import { parseApiResponse } from '@/shared/api/parseApiResponse';

import {
  campaignRegistrationSchema,
  type CampaignRegistration,
  type RolloutPromotion,
  type RolloutSelection,
} from './campaignSchemas';

// 서버 RegisterCampaignRequest.Rollout. 쓰지 않는 조건은 키를 빼고 보낸다
export type RolloutInput = {
  selection: RolloutSelection;
  /** 우선 방식에서만. 먼저 채울 지역·공장 */
  priorityValues?: string[];
  /** 단계별 누적 비율(%). 마지막은 100 */
  stages: number[];
  promotion: RolloutPromotion;
  /** AUTO 에서만 */
  autoPromotion?: { minSuccessRate: number; minReportCount: number; minWaitMinutes: number };
  /** 자동 중단을 쓸 때만 */
  autoHalt?: { maxFailureRate: number; minReportCount: number };
};

// 서버 RegisterCampaignRequest
export type RegisterCampaignInput = {
  name: string;
  artifactId: number;
  /** 고른 파일의 버전 */
  targetVersion: string;
  target: {
    /** 고른 파일의 차종 */
    model: string;
    /** 비어 있으면 전체 */
    hwVersions: string[];
    /** 비어 있으면 전체 */
    regions: string[];
    /** null 이면 제한 없음 */
    currentVersionMin: string | null;
    currentVersionMax: string | null;
  };
  /** ISO-8601 UTC */
  startAt: string;
  endAt: string;
  /** 카나리 정책. 없으면 대상 전체에 한 번에 배포한다 */
  rollout?: RolloutInput;
};

/**
 * 캠페인을 등록한다. 등록 즉시 활성 상태가 된다.
 * @throws 같은 대상 조건·파일의 활성·일시 중지 캠페인이 있으면 ApiError(409, ACTIVE_CAMPAIGN_EXISTS)
 */
export async function registerCampaign(
  input: RegisterCampaignInput,
): Promise<CampaignRegistration> {
  const response = await httpClient.post<unknown>('/admin/campaigns', input);
  return parseApiResponse(response.data, campaignRegistrationSchema);
}
