import { act, render, screen, waitFor } from '@testing-library/react';
import type { MarkerClusterGroup } from 'leaflet';
import { createRef, type Ref } from 'react';
import { CircleMarker, MapContainer, Pane } from 'react-leaflet';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { clusterIconSize, createClusterIcon, MarkerClusterLayer } from './MarkerClusterLayer';

type TestMarker = { center: [number, number]; fillColor: string };

const NEARBY: readonly TestMarker[] = [
  { center: [37.5, 127], fillColor: '#2563eb' },
  { center: [37.5001, 127.0001], fillColor: '#7c3aed' },
];

function layerTree(ref: Ref<MarkerClusterGroup>, markers: readonly TestMarker[]) {
  return (
    // 실제 지도는 TileLayer 가 maxZoom 을 정한다. 묶음 계산에 필요해 여기서는 직접 준다
    <MapContainer center={[37.5, 127]} zoom={10} maxZoom={18}>
      <Pane name="orbit-vehicles">
        <MarkerClusterLayer ref={ref} clusterLabel={(count) => `차량 ${count}대`}>
          {markers.map(({ center, fillColor }) => (
            <CircleMarker
              key={center.join(',')}
              center={center}
              radius={4}
              pathOptions={{ fillColor }}
            />
          ))}
        </MarkerClusterLayer>
      </Pane>
    </MapContainer>
  );
}

function renderLayer(markers: readonly TestMarker[]) {
  const ref = createRef<MarkerClusterGroup>();
  const view = render(layerTree(ref, markers));
  return { ref, rerender: (next: readonly TestMarker[]) => view.rerender(layerTree(ref, next)) };
}

const ICON_OPTIONS = { clusterLabel: (count: number) => `차량 ${count}대` };

describe('MarkerClusterLayer', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('자식 마커를 지도 대신 묶음 레이어에 넣는다', async () => {
    const { ref } = renderLayer(NEARBY);

    // 자식 마커는 모았다가 한 번에 넣으므로 렌더 직후가 아니라 다음 microtask 에 들어간다
    await waitFor(() => expect(ref.current?.getLayers()).toHaveLength(2));
  });

  it('차량을 넣는 도중 지도를 벗어나도 오류가 나지 않는다', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    // 시각을 잴 때마다 150ms 씩 흐르게 해, 200대를 넣은 뒤 남은 차량을 다음 차례로 미루는 상황을 만든다
    let now = 0;
    vi.spyOn(Date.prototype, 'getTime').mockImplementation(() => (now += 150));
    const many = Array.from({ length: 400 }, (_, index): TestMarker => ({
      center: [37.5 + index * 0.001, 127],
      fillColor: '#2563eb',
    }));
    const { unmount } = render(layerTree(createRef(), many));
    await act(() => Promise.resolve());

    unmount();

    expect(() => vi.advanceTimersByTime(1000)).not.toThrow();
  });

  describe('묶음 아이콘이 그려진 뒤', () => {
    /** jsdom 지도는 크기가 0 이라 묶음이 보이지 않는다. 크기를 주고 묶음 아이콘이 그려질 때까지 기다린다 */
    async function renderDrawnCluster() {
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800);
      vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(600);
      const view = renderLayer(NEARBY);
      await waitFor(() => expect(screen.getByText('차량 2대')).toBeInTheDocument());
      if (!view.ref.current) throw new Error('묶음 레이어가 없다');
      return { ...view, refresh: vi.spyOn(view.ref.current, 'refreshClusters') };
    }

    it('안에 든 마커 색이 바뀌면 그 묶음을 다시 그린다', async () => {
      const { rerender, refresh } = await renderDrawnCluster();

      rerender(NEARBY.map((marker) => ({ ...marker, fillColor: '#ea580c' })));

      expect(refresh).toHaveBeenCalledTimes(1);
    });

    it('색이 그대로면 다시 그리지 않는다', async () => {
      const { rerender, refresh } = await renderDrawnCluster();

      rerender(NEARBY.map((marker) => ({ ...marker })));

      expect(refresh).not.toHaveBeenCalled();
    });
  });
});

describe('createClusterIcon', () => {
  it('대수를 보여 주고 읽기 도구에는 문구를 읽게 한다', () => {
    const icon = createClusterIcon(12, ['#2563eb'], ICON_OPTIONS).createIcon();

    expect(icon).toHaveTextContent('12차량 12대');
    expect(icon.querySelector('[aria-hidden="true"]')).toHaveTextContent(/^12$/);
  });

  it('천 단위에 쉼표를 넣고 지름을 키운다', () => {
    const icon = createClusterIcon(1200, [], ICON_OPTIONS).createIcon();

    expect(icon.querySelector('[aria-hidden="true"]')).toHaveTextContent(/^1,200$/);
    expect(icon.style.width).toBe('40px');
  });
});

describe('clusterIconSize', () => {
  it.each([
    [99, 32],
    [100, 36],
    [999, 36],
    [1000, 40],
  ])('%i대면 지름 %ipx', (count, size) => {
    expect(clusterIconSize(count)).toBe(size);
  });
});
