import { render } from '@testing-library/react';
import type { MarkerClusterGroup } from 'leaflet';
import { createRef } from 'react';
import { CircleMarker, MapContainer, Pane } from 'react-leaflet';
import { describe, expect, it } from 'vitest';

import { MarkerClusterLayer } from './MarkerClusterLayer';

function renderLayer(positions: [number, number][]) {
  const ref = createRef<MarkerClusterGroup>();
  render(
    // 실제 지도는 TileLayer 가 maxZoom 을 정한다. 묶음 계산에 필요해 여기서는 직접 준다
    <MapContainer center={[37.5, 127]} zoom={10} maxZoom={18}>
      <Pane name="orbit-vehicles">
        <MarkerClusterLayer ref={ref} clusterLabel={(count) => `차량 ${count}대`}>
          {positions.map((center) => (
            <CircleMarker key={center.join(',')} center={center} radius={4} />
          ))}
        </MarkerClusterLayer>
      </Pane>
    </MapContainer>,
  );
  return { ref };
}

describe('MarkerClusterLayer', () => {
  it('자식 마커를 지도 대신 묶음 레이어에 넣는다', () => {
    const { ref } = renderLayer([
      [37.5, 127],
      [37.5001, 127.0001],
    ]);

    expect(ref.current?.getLayers()).toHaveLength(2);
  });
});
