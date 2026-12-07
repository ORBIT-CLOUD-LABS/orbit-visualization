// MarkerClusterLayer 는 react-leaflet 의 지도 context 가 있어야 그려진다.
// react-leaflet 을 reactLeafletMock 으로 바꾼 테스트에서는
// vi.mock('@/shared/map/MarkerClusterLayer', () => import('@/test/markerClusterLayerMock')) 로 함께 바꿔 쓴다.
// 묶지 않고 자식 마커(팝업 내용)를 그대로 그린다.
import type { ReactNode } from 'react';

export function MarkerClusterLayer({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}
