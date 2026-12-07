import type { Layer } from 'leaflet';
import { useCallback, useRef, useState } from 'react';

function hasSameIds(previous: ReadonlySet<string> | null, next: ReadonlySet<string>) {
  return (
    previous !== null && previous.size === next.size && [...next].every((id) => previous.has(id))
  );
}

/**
 * 지도에서 묶이지 않고 따로 그려진 차량. 묶인 차량의 배정 선을 숨기는 데 쓴다.
 * 차량 마커의 ref 에 trackMarker(vehicleId) 를, 묶음 레이어에 onUnclusteredChange 를 넘긴다.
 * 묶음 레이어가 아직 알리지 않았으면 unclusteredIds 는 null 이다
 */
export function useUnclusteredVehicles() {
  const vehicleIdsByLayer = useRef(new WeakMap<Layer, string>());
  const [unclusteredIds, setUnclusteredIds] = useState<ReadonlySet<string> | null>(null);

  const trackMarker = useCallback(
    (vehicleId: string) => (layer: Layer | null) => {
      if (layer !== null) {
        vehicleIdsByLayer.current.set(layer, vehicleId);
      }
    },
    [],
  );

  const onUnclusteredChange = useCallback((layers: ReadonlySet<Layer>) => {
    const ids = new Set<string>();
    for (const layer of layers) {
      const vehicleId = vehicleIdsByLayer.current.get(layer);
      if (vehicleId !== undefined) {
        ids.add(vehicleId);
      }
    }
    // 마커가 그대로면 지도를 다시 그리지 않도록 이전 값을 둔다
    setUnclusteredIds((previous) => (hasSameIds(previous, ids) ? previous : ids));
  }, []);

  return { unclusteredIds, trackMarker, onUnclusteredChange };
}
