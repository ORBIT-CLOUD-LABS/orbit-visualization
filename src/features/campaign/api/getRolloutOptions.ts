import { httpClient } from '@/shared/api/httpClient';
import { parseApiResponse } from '@/shared/api/parseApiResponse';

import { rolloutOptionsSchema, type RolloutOptions } from './campaignSchemas';

/** 카나리 정책 선택지·값 범위·기본값. 화면이 아는 선정·승격 방식만 남긴다 */
export async function getRolloutOptions(signal?: AbortSignal): Promise<RolloutOptions> {
  const response = await httpClient.get<unknown>('/admin/campaigns/rollout-options', { signal });
  return parseApiResponse(response.data, rolloutOptionsSchema);
}
