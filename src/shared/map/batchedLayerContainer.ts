import type { Layer, MarkerClusterGroup } from 'leaflet';

/** react-leaflet context 의 layerContainer 로 넣을 수 있는 모양(@react-leaflet/core 의 ControlledLayer) */
type LayerContainer = {
  addLayer(layer: Layer): void;
  removeLayer(layer: Layer): void;
};

/**
 * react-leaflet 은 자식 레이어를 effect 마다 하나씩 addLayer 로 넣는다. 묶음 레이어는 한 개씩 넣으면
 * 넣을 때마다 묶음을 다시 계산하고 chunkedLoading 도 쓰지 못하므로, 한 렌더에서 들어온 추가·삭제를
 * 모았다가 다음 microtask 에 addLayers·removeLayers 로 한 번에 넘긴다
 */
export function createBatchedLayerContainer(group: MarkerClusterGroup): LayerContainer {
  // 레이어마다 마지막 요청만 남긴다. StrictMode 처럼 넣고 빼고 다시 넣어도 한 번만 넣는다
  const pending = new Map<Layer, 'add' | 'remove'>();

  function flush() {
    const toRemove: Layer[] = [];
    const toAdd: Layer[] = [];
    for (const [layer, action] of pending) {
      const hasLayer = group.hasLayer(layer);
      if (action === 'remove' && hasLayer) toRemove.push(layer);
      if (action === 'add' && !hasLayer) toAdd.push(layer);
    }
    pending.clear();
    if (toRemove.length > 0) group.removeLayers(toRemove);
    if (toAdd.length > 0) group.addLayers(toAdd);
  }

  function enqueue(layer: Layer, action: 'add' | 'remove') {
    if (pending.size === 0) queueMicrotask(flush);
    pending.set(layer, action);
  }

  return {
    addLayer: (layer) => enqueue(layer, 'add'),
    removeLayer: (layer) => enqueue(layer, 'remove'),
  };
}
