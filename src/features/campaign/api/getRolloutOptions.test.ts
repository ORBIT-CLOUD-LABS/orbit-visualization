import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { success } from '@/mocks/apiEnvelope';
import { rolloutOptionsFixture } from '@/mocks/campaignHandlers';
import { server } from '@/mocks/server';

import { getRolloutOptions } from './getRolloutOptions';

const ROLLOUT_OPTIONS_PATH = '/api/v1/admin/campaigns/rollout-options';

function respondWith(data: unknown) {
  server.use(http.get(ROLLOUT_OPTIONS_PATH, () => HttpResponse.json(success(data))));
}

describe('getRolloutOptions', () => {
  it('선택지·값 범위·기본값을 검증해 돌려준다', async () => {
    await expect(getRolloutOptions()).resolves.toEqual(rolloutOptionsFixture);
  });

  it('처음 보는 선정·승격 방식은 버리고 아는 값만 남긴다', async () => {
    respondWith({
      ...rolloutOptionsFixture,
      selections: ['RATIO', 'VEHICLE_LIST'],
      promotions: ['MANUAL', 'SCHEDULED'],
      defaultPromotion: 'SCHEDULED',
    });

    await expect(getRolloutOptions()).resolves.toMatchObject({
      selections: ['RATIO'],
      promotions: ['MANUAL'],
      defaultPromotion: 'MANUAL',
    });
  });

  it('값 범위가 정수가 아니면 형식 오류를 던진다', async () => {
    respondWith({ ...rolloutOptionsFixture, stagePercent: { min: '1', max: 100 } });

    await expect(getRolloutOptions()).rejects.toThrow('서버 응답 data 형식이 다릅니다');
  });
});
