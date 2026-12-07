import type { ReactNode } from 'react';
import { Popup } from 'react-leaflet';

type MapPopupProps = {
  children: ReactNode;
};

/**
 * 마커를 누르면 여는 팝업.
 * react-leaflet 은 감싼 MapPane 의 pane 을 팝업에도 물려주므로, 다른 도형에 가리지 않게 기본 팝업 pane(z-index 700)에 둔다
 */
export function MapPopup({ children }: MapPopupProps) {
  return <Popup pane="popupPane">{children}</Popup>;
}
