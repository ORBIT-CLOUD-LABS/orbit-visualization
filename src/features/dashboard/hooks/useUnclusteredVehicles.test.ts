import { act, renderHook } from '@testing-library/react';
import { CircleMarker } from 'leaflet';
import { describe, expect, it } from 'vitest';

import { useUnclusteredVehicles } from './useUnclusteredVehicles';

function marker() {
  return new CircleMarker([37.5, 127], { radius: 4 });
}

describe('useUnclusteredVehicles', () => {
  it('묶음 레이어가 알리기 전에는 null 이다', () => {
    const { result } = renderHook(() => useUnclusteredVehicles());

    expect(result.current.unclusteredIds).toBeNull();
  });

  it('알린 마커 레이어를 차량 ID 로 바꾼다', () => {
    const { result } = renderHook(() => useUnclusteredVehicles());
    const first = marker();
    const second = marker();
    result.current.trackMarker('VH-0001')(first);
    result.current.trackMarker('VH-0002')(second);

    act(() => {
      result.current.onUnclusteredChange(new Set([second]));
    });

    expect(result.current.unclusteredIds).toEqual(new Set(['VH-0002']));
  });

  it('같은 차량 목록이 다시 오면 이전 값을 그대로 둔다', () => {
    const { result } = renderHook(() => useUnclusteredVehicles());
    const layer = marker();
    result.current.trackMarker('VH-0001')(layer);
    act(() => {
      result.current.onUnclusteredChange(new Set([layer]));
    });
    const before = result.current.unclusteredIds;

    act(() => {
      result.current.onUnclusteredChange(new Set([layer]));
    });

    expect(result.current.unclusteredIds).toBe(before);
  });
});
