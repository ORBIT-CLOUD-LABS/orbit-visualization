import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { success } from '@/mocks/apiEnvelope';
import { campaignFixtures } from '@/mocks/campaignHandlers';
import { server } from '@/mocks/server';

import { getCampaigns } from './getCampaigns';

describe('getCampaigns', () => {
  it('캠페인 목록을 검증해 돌려준다', async () => {
    await expect(getCampaigns()).resolves.toEqual(campaignFixtures);
  });

  it('일시 중지한 캠페인도 받는다', async () => {
    const paused = { ...campaignFixtures[0], status: 'PAUSED' };
    server.use(
      http.get('/api/v1/admin/campaigns', () =>
        HttpResponse.json(success({ campaigns: [paused] })),
      ),
    );

    await expect(getCampaigns()).resolves.toEqual([paused]);
  });

  it('모르는 상태가 오면 오류를 던진다', async () => {
    server.use(
      http.get('/api/v1/admin/campaigns', () =>
        HttpResponse.json(success({ campaigns: [{ ...campaignFixtures[0], status: 'ARCHIVED' }] })),
      ),
    );

    await expect(getCampaigns()).rejects.toThrow('data 형식');
  });
});
