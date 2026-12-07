import { circleMarker, MarkerClusterGroup } from 'leaflet';
import 'leaflet.markercluster';
import { describe, expect, it, vi } from 'vitest';

import { createBatchedLayerContainer } from './batchedLayerContainer';

function setup() {
  const group = new MarkerClusterGroup();
  const addLayers = vi.spyOn(group, 'addLayers');
  const removeLayers = vi.spyOn(group, 'removeLayers');
  return { group, addLayers, removeLayers, container: createBatchedLayerContainer(group) };
}

const marker = () => circleMarker([37.5, 127]);

/** 모아 둔 요청은 다음 microtask 에 넘어간다 */
const nextMicrotask = () => Promise.resolve();

describe('createBatchedLayerContainer', () => {
  it('한 렌더에서 넣은 레이어를 다음 microtask 에 한 번에 넣는다', async () => {
    const { group, addLayers, container } = setup();
    const layers = [marker(), marker(), marker()];

    for (const layer of layers) container.addLayer(layer);
    expect(group.getLayers()).toHaveLength(0);
    await nextMicrotask();

    expect(addLayers).toHaveBeenCalledTimes(1);
    expect(group.getLayers()).toHaveLength(3);
    expect(layers.every((layer) => group.hasLayer(layer))).toBe(true);
  });

  it('넣기 전에 뺀 레이어는 넣지 않는다', async () => {
    const { group, addLayers, container } = setup();
    const layer = marker();

    container.addLayer(layer);
    container.removeLayer(layer);
    await nextMicrotask();

    expect(addLayers).not.toHaveBeenCalled();
    expect(group.hasLayer(layer)).toBe(false);
  });

  it('넣고 빼고 다시 넣으면 한 번만 넣는다', async () => {
    const { group, container } = setup();
    const layer = marker();

    container.addLayer(layer);
    container.removeLayer(layer);
    container.addLayer(layer);
    await nextMicrotask();

    expect(group.getLayers()).toEqual([layer]);
  });

  it('들어 있는 레이어를 빼면 한 번에 뺀다', async () => {
    const { group, removeLayers, container } = setup();
    const layers = [marker(), marker()];
    for (const layer of layers) container.addLayer(layer);
    await nextMicrotask();

    for (const layer of layers) container.removeLayer(layer);
    await nextMicrotask();

    expect(removeLayers).toHaveBeenCalledTimes(1);
    expect(group.getLayers()).toHaveLength(0);
  });
});
