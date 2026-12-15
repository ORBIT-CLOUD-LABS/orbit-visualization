import { Link } from 'react-router';

import type { EdgeColor } from '@/shared/cdnEdge/edgeColor';
import { EdgeIdWithColor } from '@/shared/cdnEdge/EdgeIdWithColor';
import { routePaths } from '@/shared/config/routes';
import { formatClockTime } from '@/shared/lib/formatClockTime';
import { EMPTY_VALUE } from '@/shared/ui/emptyValue';
import { UpdateProgressBadge } from '@/shared/vehicle/UpdateProgressBadge';
import { VehicleResultBadge } from '@/shared/vehicle/VehicleResultBadge';

import type { VehicleMarker } from '../lib/toVehicleMarkers';

type VehicleMarkerPopupProps = {
  marker: VehicleMarker;
  /** 배정 Edge 에 붙일 Edge 구분색 */
  edgeColors: ReadonlyMap<string, EdgeColor>;
};

/**
 * 차량 마커를 누르면 보이는 내용. 차량 상세로 가는 링크를 둔다.
 * 지도에는 배정 Edge 를 색으로만 보여 주므로, 실제로 파일을 받은 Edge 는 여기서 함께 보여 준다
 */
export function VehicleMarkerPopup({ marker, edgeColors }: VehicleMarkerPopupProps) {
  return (
    <div className="flex flex-col gap-2 font-sans text-xs text-fg">
      <Link
        to={routePaths.vehicleDetail(marker.vehicleId)}
        // leaflet.css 의 `.leaflet-container a` 색이 유틸리티보다 우선해 ! 로 덮는다
        className="font-mono text-sm text-primary! hover:underline"
      >
        {marker.vehicleId}
      </Link>
      {/* Leaflet 이 내용 폭으로 팝업 폭을 정하므로 열도 내용 폭으로 둔다 (index.css 토큰 참고) */}
      <dl className="grid grid-cols-label-value items-center gap-x-3 gap-y-1 whitespace-nowrap">
        <dt className="text-fg-muted">최근 결과</dt>
        <dd>
          <VehicleResultBadge result={marker.result} />
        </dd>
        <dt className="text-fg-muted">진행 상태</dt>
        <dd>
          <UpdateProgressBadge
            progress={marker.updateProgress}
            campaignId={marker.progressCampaignId}
          />
        </dd>
        <dt className="text-fg-muted">마지막 위치</dt>
        <dd className="font-mono">{formatClockTime(marker.locatedAt) ?? EMPTY_VALUE}</dd>
        <dt className="text-fg-muted">배정 Edge</dt>
        <dd className="font-mono">
          <EdgeIdWithColor edgeId={marker.assignedEdgeId} edgeColors={edgeColors} />
        </dd>
        <dt className="text-fg-muted">다운로드 Edge</dt>
        <dd className="font-mono">{marker.downloadedEdgeId ?? EMPTY_VALUE}</dd>
      </dl>
    </div>
  );
}
