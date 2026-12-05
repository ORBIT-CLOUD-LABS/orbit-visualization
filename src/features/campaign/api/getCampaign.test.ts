import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { success } from '@/mocks/apiEnvelope';
import { campaignDetailFixture } from '@/mocks/campaignHandlers';
import { server } from '@/mocks/server';

import { getCampaign } from './getCampaign';

function respondWith(data: unknown) {
  server.use(http.get('/api/v1/admin/campaigns/7', () => HttpResponse.json(success(data))));
}

describe('getCampaign', () => {
  it('카나리 정책을 받고 진행 상태는 버린다', async () => {
    const {
      currentStage: _stage,
      stageStartedAt: _startedAt,
      ...policy
    } = campaignDetailFixture.rollout;

    await expect(getCampaign(7)).resolves.toMatchObject({ campaignId: 7, rollout: policy });
    await expect(getCampaign(7)).resolves.not.toHaveProperty('rollout.currentStage');
  });

  it('정책이 없는 캠페인은 rollout 이 null 이다', async () => {
    respondWith({ ...campaignDetailFixture, rollout: null });

    await expect(getCampaign(7)).resolves.toMatchObject({ rollout: null });
  });

  it('처음 보는 선정·승격 방식도 받는다', async () => {
    respondWith({
      ...campaignDetailFixture,
      rollout: { ...campaignDetailFixture.rollout, selection: 'VEHICLE_LIST', promotion: 'X' },
    });

    await expect(getCampaign(7)).resolves.toMatchObject({
      rollout: { selection: 'VEHICLE_LIST', promotion: 'X' },
    });
  });
});
