import { describe, expect, it } from 'vitest';

import { vehicleStatusFixture } from '@/mocks/dashboardHandlers';

import { createVehicleMarkerCache, toVehicleMarkers } from './toVehicleMarkers';

const LOCATED_AT = '2026-11-24T01:00:00.000Z';

describe('toVehicleMarkers', () => {
  it('위치를 보낸 차량만 마커로 바꾼다', () => {
    const markers = toVehicleMarkers([
      vehicleStatusFixture({
        vehicleId: 'VH-0001',
        location: { latitude: 37.5, longitude: 127, updatedAt: LOCATED_AT },
      }),
      vehicleStatusFixture({ vehicleId: 'VH-0002', location: null }),
    ]);

    expect(markers).toEqual([
      {
        vehicleId: 'VH-0001',
        position: [37.5, 127],
        result: 'SUCCEEDED',
        updateProgress: 'IDLE',
        progressCampaignId: null,
        locatedAt: LOCATED_AT,
        assignedEdgeId: 'edge-seoul',
        downloadedEdgeId: 'edge-seoul',
      },
    ]);
  });

  it('cache 를 넘기면 같은 차량 상태 객체의 마커를 재사용한다', () => {
    const unchanged = vehicleStatusFixture({
      vehicleId: 'VH-0001',
      location: { latitude: 37.5, longitude: 127, updatedAt: LOCATED_AT },
    });
    const cache = createVehicleMarkerCache();
    const [first] = toVehicleMarkers([unchanged], cache);

    const [again] = toVehicleMarkers([unchanged], cache);

    expect(again).toBe(first);
  });

  it('결과만 바뀌고 위치가 그대로면 같은 좌표 배열을 넘겨 마커를 옮기지 않는다', () => {
    const location = { latitude: 37.5, longitude: 127, updatedAt: LOCATED_AT };
    const cache = createVehicleMarkerCache();
    const [before] = toVehicleMarkers([vehicleStatusFixture({ location })], cache);

    const [statusChanged] = toVehicleMarkers(
      [vehicleStatusFixture({ location, lastResult: 'FAILED' })],
      cache,
    );
    const [moved] = toVehicleMarkers(
      [vehicleStatusFixture({ location: { ...location, latitude: 35.1 } })],
      cache,
    );

    expect(statusChanged?.result).toBe('FAILED');
    expect(statusChanged?.position).toBe(before?.position);
    expect(moved?.position).toEqual([35.1, 127]);
  });

  it('위치를 보낸 차량이 없으면 빈 목록이다', () => {
    expect(toVehicleMarkers([vehicleStatusFixture({ location: null })])).toEqual([]);
  });
});
