import { useQuery, type UseQueryResult } from '@tanstack/react-query';

import { campaignKeys } from '../api/campaignKeys';
import type { RolloutOptions } from '../api/campaignSchemas';
import { getRolloutOptions } from '../api/getRolloutOptions';

export function useRolloutOptions(): UseQueryResult<RolloutOptions> {
  return useQuery({
    queryKey: campaignKeys.rolloutOptions(),
    queryFn: ({ signal }) => getRolloutOptions(signal),
    // 서버 도메인 규칙이라 서버를 다시 배포하기 전에는 바뀌지 않는다
    staleTime: Infinity,
  });
}
