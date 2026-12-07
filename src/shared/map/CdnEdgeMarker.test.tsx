import { render, screen, waitFor } from '@testing-library/react';
import { Marker, type Map as LeafletMap } from 'leaflet';
import { createRef, type ReactElement } from 'react';
import { MapContainer } from 'react-leaflet';
import { describe, expect, it } from 'vitest';

import { cdnEdgeStatusFixture } from '@/mocks/cdnEdgeHandlers';

import { CdnEdgeMarker } from './CdnEdgeMarker';
import { MapPane } from './MapPane';

// 실제 Leaflet 으로 그려 pane 위치와 아이콘을 확인한다
function renderMarker(popup?: ReactElement) {
  const mapRef = createRef<LeafletMap>();
  const { container } = render(
    <MapContainer ref={mapRef} center={[37.5, 127]} zoom={10}>
      <MapPane layer="edges">
        <CdnEdgeMarker edge={cdnEdgeStatusFixture()} color="edge-2" popup={popup} />
      </MapPane>
    </MapContainer>,
  );
  return { container, mapRef };
}

describe('CdnEdgeMarker', () => {
  it('Edge 구분색 네모 아이콘을 Edge pane 에 그린다', () => {
    const { container } = renderMarker();

    const icon = container.querySelector('.leaflet-marker-icon');
    expect(icon).toHaveClass('bg-edge-2', 'rounded-xs');
    expect(icon?.parentElement).toHaveClass('leaflet-orbit-edges-pane');
  });

  it('팝업이 없으면 누를 수 없다', () => {
    renderMarker();

    expect(screen.queryByRole('button', { name: '서울 Edge' })).not.toBeInTheDocument();
  });

  it('팝업이 있으면 Edge 이름으로 누를 수 있다', () => {
    renderMarker(<p>서울 Edge 상세</p>);

    expect(screen.getByRole('button', { name: '서울 Edge' })).toBeInTheDocument();
  });

  it('이름 라벨을 Edge pane 이 아닌 툴팁 pane 에 그려 다른 도형에 가리지 않게 한다', () => {
    const { container } = renderMarker();

    expect(container.querySelector('.leaflet-tooltip')?.parentElement).toHaveClass(
      'leaflet-tooltip-pane',
    );
  });

  it('팝업을 팝업 pane 에 그려 다른 도형에 가리지 않게 한다', async () => {
    const { container, mapRef } = renderMarker(<p>서울 Edge 상세</p>);

    mapRef.current?.eachLayer((layer) => {
      if (layer instanceof Marker) {
        layer.openPopup();
      }
    });

    await waitFor(() => expect(container.querySelector('.leaflet-popup')).not.toBeNull());
    expect(container.querySelector('.leaflet-popup')?.parentElement).toHaveClass(
      'leaflet-popup-pane',
    );
  });
});
