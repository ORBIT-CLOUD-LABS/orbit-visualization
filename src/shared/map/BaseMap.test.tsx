import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Browser } from 'leaflet';
import { useMapEvents } from 'react-leaflet';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BaseMap } from './BaseMap';

// zoomend 는 확대 애니메이션(250ms)이 끝나야 오므로, 시작할 때 목표 줌을 담아 오는 zoomanim 을 듣는다
function ZoomProbe({ onZoom }: { onZoom: (zoom: number) => void }) {
  useMapEvents({ zoomanim: (event) => onZoom(event.zoom) });
  return null;
}

function renderMap(onZoom: (zoom: number) => void) {
  render(
    <BaseMap tileErrorMessage="지도를 불러오지 못했습니다">
      <ZoomProbe onZoom={onZoom} />
    </BaseMap>,
  );
}

describe('BaseMap', () => {
  // Leaflet 은 3D transform 을 못 쓰는 환경에서 zoomSnap 을 무시하고 정수로 반올림한다. jsdom 이 그런 환경이라 실제 브라우저처럼 켠다
  const originalAny3d = Browser.any3d;
  beforeEach(() => {
    Object.defineProperty(Browser, 'any3d', { value: true });
  });
  afterEach(() => {
    Object.defineProperty(Browser, 'any3d', { value: originalAny3d });
  });

  it('확대 버튼을 한 번 누르면 줌이 반 단계 커진다', async () => {
    const user = userEvent.setup();
    const onZoom = vi.fn();
    renderMap(onZoom);

    await user.click(screen.getByRole('button', { name: 'Zoom in' }));

    await waitFor(() => expect(onZoom).toHaveBeenCalledWith(2.5));
  });

  it('축소 버튼을 한 번 누르면 줌이 반 단계 작아진다', async () => {
    const user = userEvent.setup();
    const onZoom = vi.fn();
    renderMap(onZoom);

    await user.click(screen.getByRole('button', { name: 'Zoom out' }));

    await waitFor(() => expect(onZoom).toHaveBeenCalledWith(1.5));
  });
});
