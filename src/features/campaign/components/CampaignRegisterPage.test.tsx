import { screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';

import { failure, success } from '@/mocks/apiEnvelope';
import { server } from '@/mocks/server';

import { renderCampaignRoute } from '../test/renderCampaignRoute';
import { CampaignRegisterPage } from './CampaignRegisterPage';

const REGISTER_PATH = '/api/v1/admin/campaigns';
const ARTIFACTS_PATH = '/api/v1/admin/artifacts';
const ROLLOUT_OPTIONS_PATH = '/api/v1/admin/campaigns/rollout-options';
const CANARY = /카나리 배포/;
const FILE_LABEL = /배포할 파일/;
const FILE_12 = '#12 · MODEL-A · 1.1.0 · 서명 키 v1';

function renderPage(url = '/campaigns/new') {
  return renderCampaignRoute(<CampaignRegisterPage />, { path: '/campaigns/new', url });
}

function captureRequest(): { body: () => unknown } {
  let body: unknown;
  server.use(
    http.post(REGISTER_PATH, async ({ request }) => {
      body = await request.json();
      return HttpResponse.json(success({ campaignId: 9 }, 'CREATED'), { status: 201 });
    }),
  );
  return { body: () => body };
}

async function fillForm(user: UserEvent) {
  await user.type(screen.getByRole('textbox', { name: /캠페인 이름/ }), 'MODEL-A 1.1.0 배포');
  await user.selectOptions(await screen.findByRole('combobox', { name: FILE_LABEL }), FILE_12);
  await user.type(screen.getByLabelText(/시작 일시/), '2026-10-28T00:00');
  await user.type(screen.getByLabelText(/종료 일시/), '2026-11-28T00:00');
}

async function chooseCanary(user: UserEvent) {
  const canary = screen.getByRole('radio', { name: CANARY });
  await vi.waitFor(() => {
    expect(canary).toBeEnabled();
  });
  await user.click(canary);
}

async function retype(user: UserEvent, name: string | RegExp, value: string) {
  const input = screen.getByRole('textbox', { name });
  await user.clear(input);
  await user.type(input, value);
}

describe('CampaignRegisterPage', () => {
  it('필수값이 비거나 기간이 뒤집히면 요청하지 않고 칸마다 알려 준다', async () => {
    const user = userEvent.setup();
    const request = captureRequest();
    renderPage();
    await screen.findByRole('option', { name: FILE_12 });

    await user.type(screen.getByLabelText(/시작 일시/), '2026-10-28T00:00');
    await user.type(screen.getByLabelText(/종료 일시/), '2026-10-27T00:00');
    await user.click(screen.getByRole('button', { name: '캠페인 등록' }));

    expect(screen.getByRole('textbox', { name: /캠페인 이름/ })).toHaveAccessibleDescription(
      '캠페인 이름을 입력하세요',
    );
    expect(screen.getByRole('combobox', { name: FILE_LABEL })).toHaveAccessibleDescription(
      '배포할 파일을 선택하세요',
    );
    expect(screen.getByText('종료 일시는 시작 일시보다 늦어야 합니다')).toBeInTheDocument();
    expect(request.body()).toBeUndefined();
  });

  it('파일을 고르면 차종·목표 버전을 채우고, 등록하면 상세로 이동한다', async () => {
    const user = userEvent.setup();
    const request = captureRequest();
    const { router } = renderPage();
    await fillForm(user);

    expect(screen.getByRole('textbox', { name: /목표 버전/ })).toHaveValue('1.1.0');
    expect(screen.getByRole('textbox', { name: /차종/ })).toHaveValue('MODEL-A');

    await user.type(screen.getByRole('textbox', { name: 'HW 버전' }), 'HW1{Enter}HW2{Enter}');
    await user.type(screen.getByRole('textbox', { name: '지역' }), 'KR{Enter}');
    await user.click(screen.getByRole('button', { name: 'HW2 삭제' }));
    await user.type(screen.getByRole('textbox', { name: '현재 버전 (최소)' }), '1.0.0');
    await user.click(screen.getByRole('button', { name: '캠페인 등록' }));

    await vi.waitFor(() => {
      expect(router.state.location.pathname).toBe('/campaigns/9');
    });
    expect(request.body()).toEqual({
      name: 'MODEL-A 1.1.0 배포',
      artifactId: 12,
      targetVersion: '1.1.0',
      target: {
        model: 'MODEL-A',
        hwVersions: ['HW1'],
        regions: ['KR'],
        currentVersionMin: '1.0.0',
        currentVersionMax: null,
      },
      startAt: new Date(2026, 9, 28, 0, 0).toISOString(),
      endAt: new Date(2026, 10, 28, 0, 0).toISOString(),
    });
  });

  it('카나리 배포를 고르면 고른 정책을 함께 보낸다', async () => {
    const user = userEvent.setup();
    const request = captureRequest();
    const { router } = renderPage();
    await fillForm(user);
    await user.type(screen.getByRole('textbox', { name: '지역' }), 'KR{Enter}JP{Enter}');

    await chooseCanary(user);
    await user.click(screen.getByRole('radio', { name: '지역 우선' }));
    await user.type(screen.getByRole('textbox', { name: '우선할 지역' }), 'KR{Enter}');
    await user.click(screen.getByRole('button', { name: '4단계 1·10·50·100' }));
    await retype(user, '3단계 비율 (%)', '40');
    await user.click(screen.getByRole('radio', { name: '자동 승격' }));
    await retype(user, /최소 대기 시간/, '30');
    await user.click(screen.getByRole('checkbox', { name: '자동 중단 사용' }));
    await user.click(screen.getByRole('button', { name: '캠페인 등록' }));

    await vi.waitFor(() => {
      expect(router.state.location.pathname).toBe('/campaigns/9');
    });
    expect(request.body()).toMatchObject({
      target: { regions: ['KR', 'JP'] },
      rollout: {
        selection: 'REGION_PRIORITY',
        priorityValues: ['KR'],
        stages: [1, 10, 40, 100],
        promotion: 'AUTO',
        autoPromotion: { minSuccessRate: 95, minReportCount: 10, minWaitMinutes: 30 },
        autoHalt: { maxFailureRate: 5, minReportCount: 10 },
      },
    });
  });

  it('카나리를 골랐다가 전체 배포로 돌아가면 정책을 보내지 않는다', async () => {
    const user = userEvent.setup();
    const request = captureRequest();
    renderPage();
    await fillForm(user);

    await chooseCanary(user);
    await user.click(screen.getByRole('radio', { name: /전체 배포/ }));
    await user.click(screen.getByRole('button', { name: '캠페인 등록' }));

    await vi.waitFor(() => {
      expect(request.body()).toBeDefined();
    });
    expect(request.body()).not.toHaveProperty('rollout');
  });

  it('단계 비율이 앞 단계보다 크지 않으면 요청하지 않고 그 단계에 알려 준다', async () => {
    const user = userEvent.setup();
    const request = captureRequest();
    renderPage();
    await fillForm(user);

    await chooseCanary(user);
    await retype(user, '2단계 비율 (%)', '1');
    await user.click(screen.getByRole('button', { name: '캠페인 등록' }));

    expect(screen.getByRole('textbox', { name: '2단계 비율 (%)' })).toHaveAccessibleDescription(
      /2단계 비율\(1%\)은 1단계\(1%\)보다 커야 합니다/,
    );
    expect(request.body()).toBeUndefined();
  });

  it('카나리 선택지를 불러오지 못하면 카나리를 막고 다시 시도할 수 있다', async () => {
    const user = userEvent.setup();
    server.use(
      http.get(
        ROLLOUT_OPTIONS_PATH,
        () => HttpResponse.json(failure('INTERNAL_SERVER_ERROR'), { status: 500 }),
        { once: true },
      ),
    );
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '카나리 선택지를 불러오지 못했습니다',
    );
    expect(screen.getByRole('radio', { name: CANARY })).toBeDisabled();
    expect(screen.getByRole('radio', { name: /전체 배포/ })).toBeChecked();

    await user.click(screen.getByRole('button', { name: '다시 시도' }));
    await chooseCanary(user);
    expect(screen.getByRole('radio', { name: '비율 (차량 ID 해시)' })).toBeChecked();
  });

  it('등록하는 동안 입력과 버튼을 막는다', async () => {
    const user = userEvent.setup();
    server.use(http.post(REGISTER_PATH, () => new Promise<never>(() => undefined)));
    renderPage();
    await fillForm(user);

    await user.click(screen.getByRole('button', { name: '캠페인 등록' }));

    expect(await screen.findByRole('button', { name: '등록 중…' })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: /캠페인 이름/ })).toBeDisabled();
  });

  it('주소의 artifactId 로 파일을 골라 둔다', async () => {
    renderPage('/campaigns/new?artifactId=10');

    expect(await screen.findByRole('textbox', { name: /목표 버전/ })).toHaveValue('');
    await screen.findByRole('option', { name: FILE_12 });
    expect(screen.getByRole('combobox', { name: FILE_LABEL })).toHaveDisplayValue(
      '#10 · MODEL-B · 2.0.1 · 서명 키 v1',
    );
    expect(screen.getByRole('textbox', { name: /목표 버전/ })).toHaveValue('2.0.1');
  });

  it.each(['abc', '999'])('주소의 artifactId 가 %s 면 고르지 않는다', async (artifactId) => {
    renderPage(`/campaigns/new?artifactId=${artifactId}`);

    await screen.findByRole('option', { name: FILE_12 });
    expect(screen.getByRole('combobox', { name: FILE_LABEL })).toHaveDisplayValue(
      '파일을 선택하세요',
    );
  });

  it('같은 활성·일시 중지 캠페인이 있으면(409) 안내 문구를 보여 주고 code 는 드러내지 않는다', async () => {
    const user = userEvent.setup();
    server.use(
      http.post(REGISTER_PATH, () =>
        HttpResponse.json(failure('ACTIVE_CAMPAIGN_EXISTS', '서버 원문'), { status: 409 }),
      ),
    );
    renderPage();
    await fillForm(user);

    await user.click(screen.getByRole('button', { name: '캠페인 등록' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      '같은 대상 조건과 목표 버전의 활성·일시 중지 캠페인이 이미 있습니다',
    );
    expect(alert).toHaveTextContent(
      '기존 캠페인을 비활성화하거나 대상 조건·목표 버전을 바꿔 주세요',
    );
    expect(document.body).not.toHaveTextContent('ACTIVE_CAMPAIGN_EXISTS');
    expect(alert).not.toHaveTextContent('서버 원문');

    await user.type(screen.getByRole('textbox', { name: /캠페인 이름/ }), '!');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('파일 목록을 불러오지 못하면 다시 시도할 수 있다', async () => {
    const user = userEvent.setup();
    server.use(
      http.get(
        ARTIFACTS_PATH,
        () => HttpResponse.json(failure('INTERNAL_SERVER_ERROR'), { status: 500 }),
        { once: true },
      ),
    );
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('파일 목록을 불러오지 못했습니다');
    await user.click(screen.getByRole('button', { name: '캠페인 등록' }));
    expect(screen.getByText('배포할 파일을 선택하세요')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '다시 시도' }));

    expect(await screen.findByRole('option', { name: FILE_12 })).toBeInTheDocument();
  });

  it('등록된 파일이 없으면 파일 등록으로 안내한다', async () => {
    server.use(http.get(ARTIFACTS_PATH, () => HttpResponse.json(success({ artifacts: [] }))));
    renderPage();

    expect(await screen.findByRole('link', { name: '파일 등록' })).toHaveAttribute(
      'href',
      '/artifacts/new',
    );
    expect(screen.getByRole('combobox', { name: FILE_LABEL })).toBeDisabled();
  });
});
