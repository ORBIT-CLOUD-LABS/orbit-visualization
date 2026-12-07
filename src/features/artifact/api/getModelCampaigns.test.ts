import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { success } from '@/mocks/apiEnvelope';
import { server } from '@/mocks/server';

import { getModelCampaigns } from './getModelCampaigns';

describe('getModelCampaigns', () => {
  it('차종으로 걸러 캠페인 목록을 받는다', async () => {
    let model: string | null = null;
    server.use(
      http.get('/api/v1/admin/campaigns', ({ request }) => {
        model = new URL(request.url).searchParams.get('model');
        return HttpResponse.json(success({ campaigns: [] }));
      }),
    );

    await expect(getModelCampaigns('MODEL-A')).resolves.toEqual([]);
    expect(model).toBe('MODEL-A');
  });

  it('일시 중지한 캠페인도 받는다', async () => {
    const paused = {
      campaignId: 7,
      name: 'MODEL-A 1.1.0 배포',
      model: 'MODEL-A',
      targetVersion: '1.1.0',
      status: 'PAUSED',
      startAt: '2026-10-28T00:00:00Z',
      endAt: '2026-11-28T00:00:00Z',
      createdAt: '2026-10-27T09:00:00Z',
    };
    server.use(
      http.get('/api/v1/admin/campaigns', () =>
        HttpResponse.json(success({ campaigns: [paused] })),
      ),
    );

    await expect(getModelCampaigns('MODEL-A')).resolves.toEqual([paused]);
  });
});
