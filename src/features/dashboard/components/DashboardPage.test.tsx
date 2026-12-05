import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { failure } from '@/mocks/apiEnvelope';
import { CDN_EDGES_URL, cdnEdgeStatusFixture, cdnEdgesResponse } from '@/mocks/cdnEdgeHandlers';
import {
  DASHBOARD_VEHICLES_URL,
  vehicleSnapshotResponse,
  vehicleStatusFixture,
} from '@/mocks/dashboardHandlers';
import { server } from '@/mocks/server';
import { fakeSseClient, type FakeSseClient } from '@/test/fakeSseClient';

import { DashboardPage } from './DashboardPage';

// 지도 자체는 VehicleMapCard 테스트에서 본다. jsdom 에서 Leaflet 을 그리지 않도록 지도만 뺀다
vi.mock('./VehicleMap', () => ({ VehicleMap: () => null }));

const EARLIER = '2026-11-24T01:00:00.000Z';
const LATER = '2026-11-24T01:00:05.000Z';

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function stats() {
  return screen.getByRole('region', { name: '차량 통계' });
}

describe('DashboardPage', () => {
  let sse: FakeSseClient;

  beforeEach(() => {
    sse = fakeSseClient();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('SSE 연결 뒤 스냅샷으로 통계와 차량 목록을 그린다', async () => {
    server.use(
      http.get(DASHBOARD_VEHICLES_URL, () =>
        vehicleSnapshotResponse([
          vehicleStatusFixture({ vehicleId: 'VH-0001', lastResult: 'SUCCEEDED' }),
          vehicleStatusFixture({ vehicleId: 'VH-0002', lastResult: 'FAILED' }),
          vehicleStatusFixture({ vehicleId: 'VH-0003', lastResult: null }),
        ]),
      ),
    );
    renderPage();

    expect(screen.getByRole('heading', { name: '대시보드' })).toBeInTheDocument();
    expect(screen.getByText('연결 중')).toBeInTheDocument();

    sse.setStatus('connected');

    expect(await screen.findByRole('link', { name: 'VH-0001' })).toBeInTheDocument();
    expect(screen.getByText('실시간 연결됨')).toBeInTheDocument();
    expect(stats()).toHaveTextContent('전체 차량3최근 결과 SUCCEEDED1최근 결과 FAILED1결과 없음1');
  });

  it('SSE 변경분이 오면 updatedAt 이 늦은 것만 목록과 통계에 반영한다', async () => {
    server.use(
      http.get(DASHBOARD_VEHICLES_URL, () =>
        vehicleSnapshotResponse([vehicleStatusFixture({ updatedAt: EARLIER, lastResult: null })]),
      ),
    );
    renderPage();
    sse.setStatus('connected');
    await screen.findByRole('link', { name: 'VH-0001' });

    sse.emit('vehicles', [
      vehicleStatusFixture({ updatedAt: LATER, lastResult: 'FAILED', failureReason: 'DOWNLOAD' }),
    ]);
    sse.emit('vehicles', [vehicleStatusFixture({ updatedAt: EARLIER, lastResult: 'SUCCEEDED' })]);

    expect(await screen.findByText('DOWNLOAD')).toBeInTheDocument();
    const row = screen.getByRole('row', { name: /VH-0001/ });
    expect(within(row).getByText('FAILED')).toBeInTheDocument();
    expect(stats()).toHaveTextContent('최근 결과 FAILED1');
  });

  it('재연결 중이면 배지로 알린다', () => {
    renderPage();

    sse.setStatus('reconnecting');

    expect(screen.getByText('재연결 중')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '다시 연결' })).not.toBeInTheDocument();
  });

  it('연결이 끊기면 경고를 보여 주고 다시 연결할 수 있다', async () => {
    const user = userEvent.setup();
    renderPage();
    sse.setStatus('connected');
    await screen.findByRole('link', { name: 'VH-0001' });

    sse.setStatus('disconnected');

    expect(screen.getByText('실시간 연결 끊김')).toBeInTheDocument();
    expect(
      screen.getByText(
        /^실시간 연결이 끊겨 화면이 갱신되지 않습니다\. 마지막 갱신 \d{2}:\d{2}:\d{2}$/,
      ),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '다시 연결' }));

    expect(sse.reconnect).toHaveBeenCalledOnce();
  });

  it('keep-alive 를 받으면 연결 확인 시각만 바꾸고 마지막 갱신 시각은 그대로 둔다', async () => {
    // Date 만 고정한다. timer 까지 바꾸면 findBy 가 멈춘다
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 24, 10, 0, 31));
    renderPage();
    sse.setStatus('connected');
    await screen.findByRole('link', { name: 'VH-0001' });
    expect(screen.getByText(/^마지막 갱신/)).toHaveTextContent('마지막 갱신 10:00:31');
    expect(screen.getByText(/^연결 확인/)).toHaveTextContent('연결 확인 —');

    vi.setSystemTime(new Date(2026, 10, 24, 10, 0, 46));
    sse.keepAlive();

    expect(screen.getByText(/^연결 확인/)).toHaveTextContent('연결 확인 10:00:46');
    expect(screen.getByText(/^마지막 갱신/)).toHaveTextContent('마지막 갱신 10:00:31');

    sse.setStatus('disconnected');

    expect(
      screen.getByText('실시간 연결이 끊겨 화면이 갱신되지 않습니다. 마지막 갱신 10:00:31'),
    ).toBeInTheDocument();
  });

  it('스냅샷을 받기 전에는 로딩 상태를 보여 준다', () => {
    renderPage();

    expect(screen.getByText('차량 목록을 불러오는 중입니다')).toBeInTheDocument();
    expect(within(stats()).getAllByText('—')).toHaveLength(4);
  });

  it('스냅샷을 불러오지 못하면 오류를 보여 주고 다시 시도할 수 있다', async () => {
    const user = userEvent.setup();
    let isServerUp = false;
    server.use(
      http.get(DASHBOARD_VEHICLES_URL, () =>
        isServerUp
          ? vehicleSnapshotResponse([vehicleStatusFixture()])
          : HttpResponse.json(failure('INTERNAL_SERVER_ERROR', '서버 오류'), { status: 500 }),
      ),
    );
    renderPage();
    sse.setStatus('connected');

    const list = screen.getByRole('region', { name: '차량 목록' });
    expect(await within(list).findByRole('alert')).toHaveTextContent(
      '차량 목록을 불러오지 못했습니다',
    );
    const map = screen.getByRole('region', { name: '차량 위치 · 배정 Edge' });
    expect(within(map).getByRole('alert')).toHaveTextContent('차량 위치를 불러오지 못했습니다');

    isServerUp = true;
    await user.click(within(list).getByRole('button', { name: '다시 시도' }));

    expect(await within(list).findByRole('link', { name: 'VH-0001' })).toBeInTheDocument();
  });

  it('CDN Edge 상태를 조회해 Edge 카드에 그린다', async () => {
    server.use(
      http.get(CDN_EDGES_URL, () =>
        cdnEdgesResponse([cdnEdgeStatusFixture({ healthy: false, assignedVehicles: 3 })]),
      ),
    );
    renderPage();

    const card = screen.getByRole('region', { name: 'CDN Edge 상태' });
    expect(await within(card).findByText('배정 3대')).toBeInTheDocument();
    expect(within(card).getByText('장애')).toBeInTheDocument();
  });

  it('CDN Edge 상태를 불러오지 못하면 Edge 카드에서 다시 시도할 수 있다', async () => {
    const user = userEvent.setup();
    let isServerUp = false;
    server.use(
      http.get(CDN_EDGES_URL, () =>
        isServerUp
          ? cdnEdgesResponse([cdnEdgeStatusFixture()])
          : HttpResponse.json(failure('INTERNAL_SERVER_ERROR', '서버 오류'), { status: 500 }),
      ),
    );
    renderPage();

    const card = screen.getByRole('region', { name: 'CDN Edge 상태' });
    expect(await within(card).findByRole('alert')).toHaveTextContent(
      'CDN Edge 상태를 불러오지 못했습니다',
    );

    isServerUp = true;
    await user.click(within(card).getByRole('button', { name: '다시 시도' }));

    expect(await within(card).findByText('edge-seoul')).toBeInTheDocument();
  });

  it('지도를 펼치면 Edge 카드를 숨기고 접으면 다시 보여 준다', async () => {
    const user = userEvent.setup();
    renderPage();

    expect(screen.getByRole('region', { name: 'CDN Edge 상태' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '크게 보기' }));

    expect(screen.queryByRole('region', { name: 'CDN Edge 상태' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '작게 보기' }));

    expect(screen.getByRole('region', { name: 'CDN Edge 상태' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '크게 보기' })).toBeInTheDocument();
  });

  it('지도를 펼치고 접어도 차량 목록 필터를 유지한다', async () => {
    const user = userEvent.setup();
    server.use(
      http.get(DASHBOARD_VEHICLES_URL, () =>
        vehicleSnapshotResponse([
          vehicleStatusFixture({ vehicleId: 'VH-0001' }),
          vehicleStatusFixture({ vehicleId: 'VH-0002' }),
        ]),
      ),
    );
    renderPage();
    sse.setStatus('connected');
    await screen.findByRole('link', { name: 'VH-0001' });
    const search = screen.getByRole('searchbox', { name: 'vehicleId 검색' });
    await user.type(search, '0002');

    await user.click(screen.getByRole('button', { name: '크게 보기' }));
    await user.click(screen.getByRole('button', { name: '작게 보기' }));

    expect(search).toHaveValue('0002');
    expect(screen.queryByRole('link', { name: 'VH-0001' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'VH-0002' })).toBeInTheDocument();
  });

  it('체크인한 차량이 없으면 빈 상태를 보여 준다', async () => {
    server.use(http.get(DASHBOARD_VEHICLES_URL, () => vehicleSnapshotResponse([])));
    renderPage();
    sse.setStatus('connected');

    expect(await screen.findByText('아직 체크인한 차량이 없습니다')).toBeInTheDocument();
    expect(stats()).toHaveTextContent('전체 차량0');
  });
});
