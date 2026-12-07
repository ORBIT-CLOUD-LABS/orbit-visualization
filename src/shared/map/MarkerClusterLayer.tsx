import {
  createElementObject,
  createLayerComponent,
  extendContext,
  type LayerProps,
  type LeafletContextInterface,
} from '@react-leaflet/core';
import { CircleMarker, divIcon, MarkerClusterGroup, type Layer, type MarkerCluster } from 'leaflet';
// leaflet 이 만든 전역 L 에 MarkerClusterGroup 을 붙인다. leaflet import 뒤에 둔다
import 'leaflet.markercluster';
// 묶음이 갈라지고 합쳐질 때의 이동 애니메이션. 기본 색 테마(MarkerCluster.Default.css)는 쓰지 않는다
import 'leaflet.markercluster/dist/MarkerCluster.css';
import type { PropsWithChildren } from 'react';

import { createBatchedLayerContainer } from './batchedLayerContainer';
import { clusterRingGradient, countClusterColors } from './clusterColorRing';
import { clusterRadius } from './clusterRadius';

// 아이콘 바깥 요소는 leaflet.css 가 display: block 으로 정하므로 모양과 정렬은 안쪽 요소에 둔다
const CLUSTER_ICON_CLASS = 'rounded-full shadow-sm';
// 고리 색은 inline style 로 칠한다. 마커에 색이 없을 때만 중립색이 보인다
const CLUSTER_RING_CLASS = 'flex size-full rounded-full bg-neutral';
const CLUSTER_CONTENT_CLASS =
  'flex size-full items-center justify-center rounded-full bg-surface text-2xs font-medium text-fg';

type MarkerClusterLayerProps = PropsWithChildren<LayerProps> & {
  /** 묶음 아이콘의 이름. 화면 읽기 도구가 읽는다. 처음 값만 쓴다. 예: count => `차량 ${count}대` */
  clusterLabel: (count: number) => string;
  /** 고리에서 대수와 상관없이 맨 뒤에 칠할 채움색(미배정 등). 처음 값만 쓴다 */
  trailingColor?: string;
};

/** 대수가 늘면 글자가 들어가도록 지름을 키운다 */
export function clusterIconSize(count: number): number {
  if (count >= 1000) return 40;
  if (count >= 100) return 36;
  return 32;
}

function markerFillColor(layer: Layer): string | undefined {
  // 묶음에는 CircleMarker 만 넣는다. Leaflet 은 fillColor 가 없으면 color 로 채운다
  return layer instanceof CircleMarker
    ? (layer.options.fillColor ?? layer.options.color)
    : undefined;
}

// 묶음 아이콘을 그릴 때 읽은 마커 채움색. 색이 바뀐 마커가 든 묶음만 다시 그리는 데 쓴다
const drawnFillColors = new WeakMap<Layer, string>();

function readClusterColors(cluster: MarkerCluster): string[] {
  return cluster.getAllChildMarkers().flatMap((marker) => {
    const color = markerFillColor(marker);
    if (color === undefined) return [];
    drawnFillColors.set(marker, color);
    return color;
  });
}

type ClusterIconOptions = Pick<MarkerClusterLayerProps, 'clusterLabel' | 'trailingColor'>;

/** 대수와 안에 든 마커 채움색으로 묶음 아이콘을 만든다 */
export function createClusterIcon(
  count: number,
  colors: readonly string[],
  { clusterLabel, trailingColor }: ClusterIconOptions,
) {
  const size = clusterIconSize(count);
  const segments = countClusterColors(colors, trailingColor);

  const ring = document.createElement('span');
  ring.className = CLUSTER_RING_CLASS;
  // 고리 두께는 지름의 1/8. 비율과 두께는 실행 중에 정해지므로 inline style 로 쓴다
  ring.style.padding = `${size / 8}px`;
  if (segments.length > 0) {
    ring.style.backgroundImage = clusterRingGradient(segments);
  }
  // 아이콘 요소(role="button")의 이름은 내용에서 나온다. span 의 aria-label 은 읽히지 않으므로
  // 숫자는 화면에만 보이고, 읽기 도구에는 숨긴 문구를 읽게 한다
  const content = document.createElement('span');
  content.className = CLUSTER_CONTENT_CLASS;
  const visibleCount = document.createElement('span');
  visibleCount.textContent = count.toLocaleString('ko-KR');
  visibleCount.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span');
  label.className = 'sr-only';
  label.textContent = clusterLabel(count);
  content.append(visibleCount, label);
  ring.append(content);
  return divIcon({
    html: ring,
    className: CLUSTER_ICON_CLASS,
    iconSize: [size, size],
  });
}

function createClusterGroup(
  { clusterLabel, trailingColor }: MarkerClusterLayerProps,
  context: LeafletContextInterface,
) {
  // props 전체(children 의 차량 요소 수천 개)를 붙잡지 않도록 아이콘에 쓰는 값만 꺼내 둔다
  const iconOptions = { clusterLabel, trailingColor };
  const group = new MarkerClusterGroup({
    iconCreateFunction: (cluster: MarkerCluster) =>
      createClusterIcon(cluster.getChildCount(), readClusterColors(cluster), iconOptions),
    maxClusterRadius: clusterRadius,
    // 묶음에 마우스를 올렸을 때 그리는 범위 다각형은 차량 마커를 가려 헷갈리므로 끈다
    showCoverageOnHover: false,
    // chunkedLoading 은 켜지 않는다. 나눠 넣는 동안에는 hasLayer 가 false 라 그사이 빠진 차량을 빼지 못하고,
    // 넣는 도중 지도를 벗어나면 남은 차례가 지워진 지도를 불러 오류가 난다. 멈출 방법도 플러그인에 없다.
    // 대신 한 렌더에서 들어온 차량은 아래 container 가 모아 addLayers 한 번으로 넣는다
  });
  // 자식 마커가 지도 대신 이 묶음 레이어에 모아 들어가도록 context 의 layerContainer 를 바꾼다
  return createElementObject(
    group,
    extendContext(context, { layerContainer: createBatchedLayerContainer(group) }),
  );
}

function updateClusterGroup(
  group: MarkerClusterGroup,
  props: MarkerClusterLayerProps,
  prevProps: MarkerClusterLayerProps,
) {
  // 자식 마커의 색은 자식 effect 에서 setStyle 로 바뀌고, 그 뒤에 이 함수가 불린다.
  // 묶음 아이콘은 색이 바뀐 것을 모르므로, 그릴 때와 색이 달라진 마커가 든 묶음만 다시 그린다
  if (props.children === prevProps.children) return;
  const recolored = group.getLayers().filter((layer) => {
    const drawn = drawnFillColors.get(layer);
    return drawn !== undefined && drawn !== markerFillColor(layer);
  });
  if (recolored.length > 0) {
    // refreshClusters 는 Layer[] 를 받지 않는 타입이라 같은 뜻인 index 객체로 넘긴다
    group.refreshClusters(Object.fromEntries(recolored.map((layer, index) => [index, layer])));
  }
}

/**
 * 가까운 마커를 묶어 대수로 보여 주는 레이어. 자식으로 CircleMarker 를 넣는다.
 * 묶음 아이콘 둘레는 안에 든 마커의 채움색 비율로 칠한다.
 * 묶음 아이콘은 다른 지도 도형에 가리지 않도록 감싼 MapPane 이 아닌 기본 markerPane 에 그린다
 */
export const MarkerClusterLayer = createLayerComponent(createClusterGroup, updateClusterGroup);
