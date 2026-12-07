import {
  createElementObject,
  createLayerComponent,
  extendContext,
  type LayerProps,
  type LeafletContextInterface,
} from '@react-leaflet/core';
import { divIcon, MarkerClusterGroup, type MarkerCluster } from 'leaflet';
// leaflet 이 만든 전역 L 에 MarkerClusterGroup 을 붙인다. leaflet import 뒤에 둔다
import 'leaflet.markercluster';
import type { PropsWithChildren } from 'react';

const CLUSTER_ICON_SIZE = 32;

// 성공·실패 색과 헷갈리지 않도록 플러그인 기본 색(초록·노랑·주황) 대신 중립색으로 그린다.
// leaflet.css 의 .leaflet-marker-icon { display: block } 이 utilities 레이어보다 앞서므로 flex 는 ! 로 올린다
const CLUSTER_ICON_CLASS =
  'flex! items-center justify-center rounded-full bg-inverse/80 text-xs font-medium text-fg-inverse ring-4 ring-inverse/20';

type MarkerClusterLayerProps = PropsWithChildren<LayerProps> & {
  /** 묶음 아이콘의 이름. 화면 읽기 도구가 읽는다. 예: count => `차량 ${count}대` */
  clusterLabel: (count: number) => string;
};

function createClusterIcon(cluster: MarkerCluster, clusterLabel: (count: number) => string) {
  const count = cluster.getChildCount();
  const label = document.createElement('span');
  label.textContent = String(count);
  label.setAttribute('aria-label', clusterLabel(count));
  return divIcon({
    html: label,
    className: CLUSTER_ICON_CLASS,
    iconSize: [CLUSTER_ICON_SIZE, CLUSTER_ICON_SIZE],
  });
}

function createClusterGroup(
  { clusterLabel }: MarkerClusterLayerProps,
  context: LeafletContextInterface,
) {
  const group = new MarkerClusterGroup({
    iconCreateFunction: (cluster) => createClusterIcon(cluster, clusterLabel),
    // 묶음에 마우스를 올렸을 때 그리는 범위 다각형은 배정 선과 겹쳐 헷갈리므로 끈다
    showCoverageOnHover: false,
  });
  // 자식 마커가 지도 대신 이 묶음 레이어에 들어가도록 context 의 layerContainer 를 바꾼다
  return createElementObject(group, extendContext(context, { layerContainer: group }));
}

/**
 * 가까운 마커를 묶어 대수로 보여 주는 레이어. 자식으로 CircleMarker 등을 넣는다.
 * 개별 마커는 감싼 MapPane 에 그리고, 묶음 아이콘은 기본 markerPane 에 그린다.
 * 묶음은 대개 Edge 근처에 생기므로 Edge 마커보다 위에 두어야 대수가 가리지 않는다 (Edge 이름 라벨은 그보다 위 tooltipPane)
 */
export const MarkerClusterLayer = createLayerComponent(createClusterGroup);
