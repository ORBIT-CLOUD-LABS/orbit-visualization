import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { cdnEdgeStatusFixture } from '@/mocks/cdnEdgeHandlers';
import { vehicleStatusFixture } from '@/mocks/dashboardHandlers';
import type { CdnEdgeStatus } from '@/shared/cdnEdge/cdnEdgeSchema';
import { routePaths } from '@/shared/config/routes';
import { formatClockTime } from '@/shared/lib/formatClockTime';
import type { QueryState } from '@/shared/lib/toQueryState';
import { mockLeafletMap, mockTileLayer } from '@/test/reactLeafletMock';

import type { VehicleStatus } from '../api/vehicleStatusSchema';

import { VehicleMapCard } from './VehicleMapCard';

vi.mock('react-leaflet', () => import('@/test/reactLeafletMock'));
vi.mock('@/shared/map/MarkerClusterLayer', () => import('@/test/markerClusterLayerMock'));

const LOCATED_AT = '2026-11-24T01:00:00.000Z';
const SEOUL_EDGE = cdnEdgeStatusFixture({ latitude: 37.5, longitude: 127 });

type CardProps = {
  vehicleState: QueryState<readonly VehicleStatus[]>;
  edges?: readonly CdnEdgeStatus[];
  edgeState?: QueryState<readonly CdnEdgeStatus[]>;
  isExpanded?: boolean;
  onToggleExpanded?: () => void;
};

function card({
  vehicleState,
  edges = [SEOUL_EDGE],
  edgeState = { status: 'success', data: edges },
  isExpanded = false,
  onToggleExpanded = vi.fn(),
}: CardProps) {
  return (
    <MemoryRouter>
      <VehicleMapCard
        vehicleState={vehicleState}
        edgeState={edgeState}
        isExpanded={isExpanded}
        onToggleExpanded={onToggleExpanded}
      />
    </MemoryRouter>
  );
}

function located(vehicleId: string, latitude: number, longitude: number): VehicleStatus {
  return vehicleStatusFixture({
    vehicleId,
    location: { latitude, longitude, updatedAt: LOCATED_AT },
  });
}

describe('VehicleMapCard', () => {
  beforeEach(() => {
    mockLeafletMap.fitBounds.mockClear();
  });

  it('위치를 보낸 차량만 마커로 그리고 팝업에 결과·위치 시각·상세 링크를 둔다', () => {
    render(
      card({
        vehicleState: {
          status: 'success',
          data: [
            located('VH-0001', 37.4, 127.1),
            vehicleStatusFixture({ vehicleId: 'VH-0002', location: null }),
          ],
        },
      }),
    );

    expect(screen.getByRole('link', { name: 'VH-0001' })).toHaveAttribute(
      'href',
      routePaths.vehicleDetail('VH-0001'),
    );
    expect(screen.queryByRole('link', { name: 'VH-0002' })).not.toBeInTheDocument();
    expect(screen.getByText('SUCCEEDED')).toBeInTheDocument();
    expect(screen.getByText(formatClockTime(LOCATED_AT) ?? '')).toBeInTheDocument();
    expect(
      screen.getByText('위치 정보가 없는 차량 1대는 지도에 표시되지 않습니다'),
    ).toBeInTheDocument();
  });

  it('차량 팝업에 배정 Edge 와 실제로 파일을 받은 Edge 를 보여 준다', () => {
    render(
      card({
        vehicleState: {
          status: 'success',
          data: [
            vehicleStatusFixture({
              vehicleId: 'VH-0001',
              location: { latitude: 35.1, longitude: 129, updatedAt: LOCATED_AT },
              assignedEdgeId: 'edge-seoul',
              downloadedEdgeId: 'edge-daejeon',
            }),
          ],
        },
      }),
    );

    const assigned = screen.getByText('edge-seoul');
    expect(assigned.querySelector('[data-edge-color]')).toHaveAttribute(
      'data-edge-color',
      'edge-1',
    );
    expect(screen.getByText('edge-daejeon')).toBeInTheDocument();
  });

  it('차량 팝업에 진행 상태와 받는 중인 캠페인을 보여 준다', () => {
    render(
      card({
        vehicleState: {
          status: 'success',
          data: [
            vehicleStatusFixture({
              vehicleId: 'VH-0001',
              location: { latitude: 37.4, longitude: 127.1, updatedAt: LOCATED_AT },
              updateProgress: 'DOWNLOADING',
              progressCampaignId: 8,
            }),
          ],
        },
      }),
    );

    expect(screen.getByText('진행 상태').nextElementSibling).toHaveTextContent(/^다운로드 중#8$/);
  });

  it('Edge 는 이름 라벨로 그리고 장애면 라벨에 알린다', () => {
    render(
      card({
        vehicleState: { status: 'success', data: [] },
        edges: [
          SEOUL_EDGE,
          cdnEdgeStatusFixture({ edgeId: 'edge-busan', name: '부산', healthy: false }),
        ],
      }),
    );

    // 범례에도 Edge 이름이 있으므로 범례 밖의 지도 라벨을 찾는다
    const legend = screen.getByRole('list', { name: '지도 범례' });
    const labels = (name: string) =>
      screen.queryAllByText(name).filter((element) => !legend.contains(element));
    expect(labels('서울')).toHaveLength(1);
    expect(labels('부산 (장애)')).toHaveLength(1);
  });

  it('차량과 Edge 를 다 받으면 모든 마커가 보이게 한 번만 범위를 맞춘다', () => {
    const { rerender } = render(
      card({
        vehicleState: { status: 'success', data: [located('VH-0001', 35, 129)] },
        edgeState: { status: 'pending' },
      }),
    );
    expect(mockLeafletMap.fitBounds).not.toHaveBeenCalled();

    rerender(card({ vehicleState: { status: 'success', data: [located('VH-0001', 35, 129)] } }));

    expect(mockLeafletMap.fitBounds).toHaveBeenCalledOnce();
    expect(mockLeafletMap.fitBounds).toHaveBeenCalledWith(
      [
        [35, 127],
        [37.5, 129],
      ],
      expect.any(Object),
    );

    // SSE 로 위치가 바뀌어도 사용자가 옮긴 화면을 유지한다
    rerender(card({ vehicleState: { status: 'success', data: [located('VH-0001', 33, 126)] } }));

    expect(mockLeafletMap.fitBounds).toHaveBeenCalledOnce();
  });

  it('Edge 를 받지 못해도 차량만으로 범위를 맞춘다', () => {
    render(
      card({
        vehicleState: { status: 'success', data: [located('VH-0001', 35, 129)] },
        edgeState: { status: 'error', onRetry: vi.fn() },
      }),
    );

    expect(mockLeafletMap.fitBounds).toHaveBeenCalledWith(
      [
        [35, 129],
        [35, 129],
      ],
      expect.any(Object),
    );
  });

  it('위치를 보낸 차량이 없으면 지도 위에 안내한다', () => {
    render(
      card({
        vehicleState: {
          status: 'success',
          data: [vehicleStatusFixture({ location: null })],
        },
      }),
    );

    expect(screen.getByText('위치를 보낸 차량이 없습니다')).toBeInTheDocument();
  });

  it('Edge 별 구분색과 미배정·실패 차량 범례를 보여 준다', () => {
    render(
      card({
        vehicleState: { status: 'success', data: [] },
        edges: [SEOUL_EDGE, cdnEdgeStatusFixture({ edgeId: 'edge-busan', name: '부산' })],
      }),
    );

    const legend = screen.getByRole('list', { name: '지도 범례' });
    expect(
      within(legend)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual(['서울', '부산', '미배정 차량', '업데이트 실패']);
  });

  it('타일을 불러오지 못하면 지도 영역에 오류를 보여 준다', () => {
    render(card({ vehicleState: { status: 'success', data: [] } }));

    act(() => {
      mockTileLayer.eventHandlers?.tileerror?.();
    });

    expect(screen.getByRole('alert')).toHaveTextContent('지도를 불러오지 못했습니다');

    act(() => {
      mockTileLayer.eventHandlers?.tileload?.();
    });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('타일이 한 번 뜬 뒤의 일부 실패는 알리지 않는다', () => {
    render(card({ vehicleState: { status: 'success', data: [] } }));

    act(() => {
      mockTileLayer.eventHandlers?.tileload?.();
      mockTileLayer.eventHandlers?.tileerror?.();
    });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('불러오는 중이면 로딩 상태를 보여 준다', () => {
    render(card({ vehicleState: { status: 'pending' } }));

    expect(screen.getByText('차량 위치를 불러오는 중입니다')).toBeInTheDocument();
  });

  it('불러오지 못하면 오류와 다시 시도 버튼을 보여 준다', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(
      card({ vehicleState: { status: 'error', errorCode: 'INTERNAL_SERVER_ERROR', onRetry } }),
    );

    expect(screen.getByRole('alert')).toHaveTextContent('차량 위치를 불러오지 못했습니다');

    await user.click(screen.getByRole('button', { name: '다시 시도' }));

    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('접힌 상태에서는 크게 보기 버튼이 지도 영역을 가리키고 누르면 알린다', async () => {
    const user = userEvent.setup();
    const onToggleExpanded = vi.fn();
    render(card({ vehicleState: { status: 'success', data: [] }, onToggleExpanded }));

    const button = screen.getByRole('button', { name: '크게 보기' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    const mapArea = document.getElementById(button.getAttribute('aria-controls') ?? '');
    expect(mapArea).toContainElement(screen.getByRole('list', { name: '지도 범례' }));

    await user.click(button);

    expect(onToggleExpanded).toHaveBeenCalledOnce();
  });

  it('펼친 상태에서는 작게 보기 버튼을 보여 준다', () => {
    render(card({ vehicleState: { status: 'success', data: [] }, isExpanded: true }));

    expect(screen.getByRole('button', { name: '작게 보기' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.queryByRole('button', { name: '크게 보기' })).not.toBeInTheDocument();
  });
});
