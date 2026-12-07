import {
  createElementObject,
  createLayerComponent,
  extendContext,
  type LayerProps,
  type LeafletContextInterface,
} from '@react-leaflet/core';
import {
  divIcon,
  MarkerClusterGroup,
  type Layer,
  type Map as LeafletMap,
  type MarkerCluster,
} from 'leaflet';
// leaflet 이 만든 전역 L 에 MarkerClusterGroup 을 붙인다. leaflet import 뒤에 둔다
import 'leaflet.markercluster';
// 묶음이 갈라지고 합쳐질 때의 이동 애니메이션. 기본 색 테마(MarkerCluster.Default.css)는 쓰지 않는다
import 'leaflet.markercluster/dist/MarkerCluster.css';
import type { PropsWithChildren } from 'react';

const CLUSTER_ICON_SIZE = 32;

// 성공·실패 색과 헷갈리지 않도록 플러그인 기본 색(초록·노랑·주황) 대신 중립색으로 그린다
const CLUSTER_ICON_CLASS =
  'rounded-full bg-inverse/80 text-xs font-medium text-fg-inverse ring-4 ring-inverse/20';
// 아이콘 바깥 요소는 leaflet.css 가 display: block 으로 정하므로 가운데 정렬은 안쪽 요소에 둔다
const CLUSTER_CONTENT_CLASS = 'flex size-full items-center justify-center';

type MarkerClusterLayerProps = PropsWithChildren<LayerProps> & {
  /** 묶음 아이콘의 이름. 화면 읽기 도구가 읽는다. 처음 값만 쓴다. 예: count => `차량 ${count}대` */
  clusterLabel: (count: number) => string;
  /**
   * 묶이지 않고 따로 그린 자식 마커가 바뀌면 그 목록으로 부른다. 확대·축소, 마커 추가·이동 뒤 한 프레임에 한 번이다.
   * 처음 값만 쓰므로 바뀌지 않는 함수를 넘긴다
   */
  onUnclusteredChange?: (layers: ReadonlySet<Layer>) => void;
};

/** 따로 그린 마커가 바뀔 때마다 한 프레임에 한 번 알린다 */
function watchUnclustered(
  group: MarkerClusterGroup,
  map: LeafletMap,
  onUnclusteredChange: (layers: ReadonlySet<Layer>) => void,
) {
  let frame: number | undefined;
  function scheduleReport() {
    if (frame !== undefined) {
      return;
    }
    frame = requestAnimationFrame(() => {
      frame = undefined;
      // 따로 그린 마커만 지도에 올라간다. 묶인 마커는 묶음 아이콘만 올라간다
      onUnclusteredChange(new Set(group.getLayers().filter((layer) => map.hasLayer(layer))));
    });
  }
  // 마커를 따로 그리거나 묶을 때 플러그인이 마커·묶음 아이콘을 지도에 올리고 내린다.
  // 플러그인 안쪽 그룹의 layeradd 는 이 레이어까지 올라오지 않으므로 지도의 이벤트를 듣는다
  const mapEvents = 'layeradd layerremove';
  group.on('add', () => {
    map.on(mapEvents, scheduleReport);
    scheduleReport();
  });
  group.on('remove', () => {
    map.off(mapEvents, scheduleReport);
    if (frame !== undefined) {
      cancelAnimationFrame(frame);
      frame = undefined;
    }
  });
}

function createClusterIcon(cluster: MarkerCluster, clusterLabel: (count: number) => string) {
  const count = cluster.getChildCount();
  // 아이콘 요소(role="button")의 이름은 내용에서 나온다. span 의 aria-label 은 읽히지 않으므로
  // 숫자는 화면에만 보이고, 읽기 도구에는 숨긴 문구를 읽게 한다
  const content = document.createElement('span');
  content.className = CLUSTER_CONTENT_CLASS;
  const visibleCount = document.createElement('span');
  visibleCount.textContent = String(count);
  visibleCount.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span');
  label.className = 'sr-only';
  label.textContent = clusterLabel(count);
  content.append(visibleCount, label);
  return divIcon({
    html: content,
    className: CLUSTER_ICON_CLASS,
    iconSize: [CLUSTER_ICON_SIZE, CLUSTER_ICON_SIZE],
  });
}

function createClusterGroup(
  { clusterLabel, onUnclusteredChange }: MarkerClusterLayerProps,
  context: LeafletContextInterface,
) {
  const group = new MarkerClusterGroup({
    iconCreateFunction: (cluster) => createClusterIcon(cluster, clusterLabel),
    // 묶음에 마우스를 올렸을 때 그리는 범위 다각형은 배정 선과 겹쳐 헷갈리므로 끈다
    showCoverageOnHover: false,
    // 화면 밖 마커도 지도에 남겨, 지도에 있는지로 묶였는지만 가린다
    removeOutsideVisibleBounds: false,
  });
  if (onUnclusteredChange !== undefined) {
    watchUnclustered(group, context.map, onUnclusteredChange);
  }
  // 자식 마커가 지도 대신 이 묶음 레이어에 들어가도록 context 의 layerContainer 를 바꾼다
  return createElementObject(group, extendContext(context, { layerContainer: group }));
}

/**
 * 가까운 마커를 묶어 대수로 보여 주는 레이어. 자식으로 CircleMarker 등을 넣는다.
 * 묶음 아이콘은 다른 지도 도형에 가리지 않도록 감싼 MapPane 이 아닌 기본 markerPane 에 그린다
 */
export const MarkerClusterLayer = createLayerComponent(createClusterGroup);
