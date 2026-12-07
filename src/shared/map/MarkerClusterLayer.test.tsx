import { render, waitFor } from '@testing-library/react';
import {
  CircleMarker as LeafletCircleMarker,
  type Layer,
  type Map as LeafletMap,
  type MarkerClusterGroup,
} from 'leaflet';
import { createRef } from 'react';
import { CircleMarker, MapContainer, Pane } from 'react-leaflet';
import { describe, expect, it, vi } from 'vitest';

import { MarkerClusterLayer } from './MarkerClusterLayer';

function renderLayer(
  positions: [number, number][],
  onUnclusteredChange?: (layers: ReadonlySet<Layer>) => void,
) {
  const ref = createRef<MarkerClusterGroup>();
  const mapRef = createRef<LeafletMap>();
  render(
    // 실제 지도는 TileLayer 가 maxZoom 을 정한다. 묶음 계산에 필요해 여기서는 직접 준다
    <MapContainer ref={mapRef} center={[37.5, 127]} zoom={10} maxZoom={18}>
      <Pane name="orbit-vehicles">
        <MarkerClusterLayer
          ref={ref}
          clusterLabel={(count) => `차량 ${count}대`}
          onUnclusteredChange={onUnclusteredChange}
        >
          {positions.map((center) => (
            <CircleMarker key={center.join(',')} center={center} radius={4} />
          ))}
        </MarkerClusterLayer>
      </Pane>
    </MapContainer>,
  );
  return { ref, mapRef };
}

describe('MarkerClusterLayer', () => {
  it('자식 마커를 지도 대신 묶음 레이어에 넣는다', () => {
    const { ref } = renderLayer([
      [37.5, 127],
      [37.5001, 127.0001],
    ]);

    expect(ref.current?.getLayers()).toHaveLength(2);
  });

  it('묶이지 않고 따로 그린 마커만 알린다', async () => {
    const onUnclusteredChange = vi.fn<(layers: ReadonlySet<Layer>) => void>();
    renderLayer(
      [
        [37.5, 127],
        [37.5001, 127.0001],
        [35.1, 129],
      ],
      onUnclusteredChange,
    );

    await waitFor(() => expect(onUnclusteredChange).toHaveBeenCalled());
    const reported = [...(onUnclusteredChange.mock.lastCall?.[0] ?? [])];
    expect(reported).toHaveLength(1);
    const [far] = reported;
    expect(far instanceof LeafletCircleMarker && far.getLatLng().lat).toBe(35.1);
  });

  it('확대해 묶음이 풀리면 다시 알린다', async () => {
    const onUnclusteredChange = vi.fn<(layers: ReadonlySet<Layer>) => void>();
    const { mapRef } = renderLayer(
      [
        [37.5, 127],
        [37.501, 127.001],
      ],
      onUnclusteredChange,
    );
    await waitFor(() => expect(onUnclusteredChange.mock.lastCall?.[0].size).toBe(0));

    mapRef.current?.setZoom(18, { animate: false });

    await waitFor(() => expect(onUnclusteredChange.mock.lastCall?.[0].size).toBe(2));
  });
});
