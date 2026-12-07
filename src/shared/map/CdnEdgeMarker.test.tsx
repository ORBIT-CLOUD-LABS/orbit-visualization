import { render, waitFor } from '@testing-library/react';
import { CircleMarker, type Map as LeafletMap } from 'leaflet';
import { createRef } from 'react';
import { MapContainer } from 'react-leaflet';
import { describe, expect, it } from 'vitest';

import { cdnEdgeStatusFixture } from '@/mocks/cdnEdgeHandlers';

import { CdnEdgeMarker } from './CdnEdgeMarker';
import { MapPane } from './MapPane';

const PATH_STYLES = { healthy: {}, unhealthy: {} };

// 실제 Leaflet 으로 그려 pane 위치를 확인한다
function renderMarker() {
  const mapRef = createRef<LeafletMap>();
  const { container } = render(
    <MapContainer ref={mapRef} center={[37.5, 127]} zoom={10}>
      <MapPane layer="edges">
        <CdnEdgeMarker
          edge={cdnEdgeStatusFixture()}
          pathStyles={PATH_STYLES}
          popup={<p>서울 Edge 상세</p>}
        />
      </MapPane>
    </MapContainer>,
  );
  return { container, mapRef };
}

describe('CdnEdgeMarker', () => {
  it('이름 라벨을 Edge pane 이 아닌 툴팁 pane 에 그려 다른 도형에 가리지 않게 한다', () => {
    const { container } = renderMarker();

    expect(container.querySelector('.leaflet-tooltip')?.parentElement).toHaveClass(
      'leaflet-tooltip-pane',
    );
  });

  it('팝업을 팝업 pane 에 그려 다른 도형에 가리지 않게 한다', async () => {
    const { container, mapRef } = renderMarker();

    mapRef.current?.eachLayer((layer) => {
      if (layer instanceof CircleMarker) {
        layer.openPopup();
      }
    });

    await waitFor(() => expect(container.querySelector('.leaflet-popup')).not.toBeNull());
    expect(container.querySelector('.leaflet-popup')?.parentElement).toHaveClass(
      'leaflet-popup-pane',
    );
  });
});
