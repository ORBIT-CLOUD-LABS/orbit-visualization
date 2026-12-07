import { http, HttpResponse, type RequestHandler } from 'msw';

import { failure, success } from './apiEnvelope';

const CAMPAIGNS_PATH = '/api/v1/admin/campaigns';

export const campaignFixtures = [
  {
    campaignId: 7,
    name: 'MODEL-A 1.1.0 배포',
    model: 'MODEL-A',
    targetVersion: '1.1.0',
    status: 'ACTIVE',
    startAt: '2026-10-28T00:00:00Z',
    endAt: '2026-11-28T00:00:00Z',
    createdAt: '2026-10-27T09:00:00Z',
  },
  {
    campaignId: 6,
    name: 'MODEL-A 1.0.9 핫픽스',
    model: 'MODEL-A',
    targetVersion: '1.0.9',
    status: 'PAUSED',
    startAt: '2026-10-20T00:00:00Z',
    endAt: '2026-11-20T00:00:00Z',
    createdAt: '2026-10-19T09:00:00Z',
  },
  {
    campaignId: 5,
    name: 'MODEL-B 2.0.1 배포',
    model: 'MODEL-B',
    targetVersion: '2.0.1',
    status: 'INACTIVE',
    startAt: '2026-10-01T00:00:00Z',
    endAt: '2026-10-15T00:00:00Z',
    createdAt: '2026-09-30T09:00:00Z',
  },
];

export const campaignDetailFixture = {
  campaignId: 7,
  name: 'MODEL-A 1.1.0 배포',
  artifactId: 12,
  targetVersion: '1.1.0',
  target: {
    model: 'MODEL-A',
    hwVersions: ['HW1', 'HW2'],
    regions: ['KR'],
    currentVersionMin: '1.0.0',
    currentVersionMax: '1.0.9',
  },
  status: 'ACTIVE',
  startAt: '2026-10-28T00:00:00Z',
  endAt: '2026-11-28T00:00:00Z',
  createdAt: '2026-10-27T09:00:00Z',
  // 서버 CampaignRolloutResponse. 진행 상태(currentStage·stageStartedAt)는 화면이 쓰지 않는다
  rollout: {
    selection: 'RATIO',
    priorityValues: [],
    stages: [1, 10, 50, 100],
    promotion: 'AUTO',
    autoPromotion: { minSuccessRate: 95, minReportCount: 10, minWaitMinutes: 60 },
    autoHalt: { maxFailureRate: 5, minReportCount: 10 },
    currentStage: 2,
    stageStartedAt: '2026-10-29T00:00:00Z',
  },
};

export const campaignStatsFixture = {
  campaignId: 7,
  targetVehicles: 100,
  succeeded: 80,
  failed: 5,
  failureReasons: {
    DOWNLOAD_FAILED: 2,
    HASH_MISMATCH: 0,
    SIGNATURE_INVALID: 1,
    DOWNGRADE_REJECTED: 0,
    INSTALL_FAILED: 2,
  },
  inProgress: 15,
};

// 서버 RolloutOptionsResponse.current() 와 같은 값
export const rolloutOptionsFixture = {
  selections: ['RATIO', 'REGION_PRIORITY', 'FACTORY_PRIORITY'],
  promotions: ['MANUAL', 'AUTO'],
  stageCount: { min: 3, max: 5, defaultValue: 3 },
  stagePercent: { min: 1, max: 100, defaultValue: null },
  defaultStages: [
    { stageCount: 3, stages: [1, 10, 100] },
    { stageCount: 4, stages: [1, 10, 50, 100] },
    { stageCount: 5, stages: [1, 5, 20, 50, 100] },
  ],
  defaultPromotion: 'MANUAL',
  autoPromotion: {
    minSuccessRate: { min: 1, max: 100, defaultValue: 95 },
    minReportCount: { min: 1, max: null, defaultValue: 10 },
    minWaitMinutes: { min: 0, max: null, defaultValue: 60 },
  },
  autoHalt: {
    maxFailureRate: { min: 0, max: 99, defaultValue: 5 },
    minReportCount: { min: 1, max: null, defaultValue: 10 },
  },
};

function notFound() {
  return HttpResponse.json(failure('CAMPAIGN_NOT_FOUND'), { status: 404 });
}

export const campaignHandlers: RequestHandler[] = [
  http.get(CAMPAIGNS_PATH, () => HttpResponse.json(success({ campaigns: campaignFixtures }))),
  // /:campaignId 보다 먼저 둔다. 뒤에 두면 rollout-options 를 캠페인 ID 로 읽는다
  http.get(`${CAMPAIGNS_PATH}/rollout-options`, () =>
    HttpResponse.json(success(rolloutOptionsFixture)),
  ),
  http.get(`${CAMPAIGNS_PATH}/:campaignId`, ({ params }) =>
    params.campaignId === String(campaignDetailFixture.campaignId)
      ? HttpResponse.json(success(campaignDetailFixture))
      : notFound(),
  ),
  http.get(`${CAMPAIGNS_PATH}/:campaignId/stats`, ({ params }) =>
    params.campaignId === String(campaignStatsFixture.campaignId)
      ? HttpResponse.json(success(campaignStatsFixture))
      : notFound(),
  ),
];
