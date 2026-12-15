import { Link } from 'react-router';

import type { EdgeColor } from '@/shared/cdnEdge/edgeColor';
import { EdgeIdWithColor } from '@/shared/cdnEdge/EdgeIdWithColor';
import { routePaths } from '@/shared/config/routes';
import { formatTimestamp } from '@/shared/lib/formatDateTime';
import { Button } from '@/shared/ui/Button';
import { buttonClassName } from '@/shared/ui/buttonClassName';
import { Card } from '@/shared/ui/Card';
import { KeyValue } from '@/shared/ui/KeyValue';
import { UpdateProgressBadge } from '@/shared/vehicle/UpdateProgressBadge';
import { VehicleResultBadge } from '@/shared/vehicle/VehicleResultBadge';

import type { VehicleDetail } from '../api/vehicleSchemas';

type VehicleSummaryCardProps = {
  vehicle: VehicleDetail;
  /** 배정 Edge 에 붙일 Edge 구분색. Edge 를 받지 못했으면 빈 Map 이라 id 만 보여 준다 */
  edgeColors: ReadonlyMap<string, EdgeColor>;
  isRefreshing: boolean;
  onRefresh: () => void;
};

/** 차량 기본 정보. 제목은 vehicleId, 옆에 최근 결과 배지 */
export function VehicleSummaryCard({
  vehicle,
  edgeColors,
  isRefreshing,
  onRefresh,
}: VehicleSummaryCardProps) {
  const { lastUpdate } = vehicle;

  return (
    <Card
      className="p-6"
      title={<span className="font-mono text-2xl font-medium">{vehicle.vehicleId}</span>}
      badge={
        <span className="flex items-center gap-1.5 text-xs text-fg-muted">
          최근 결과
          <VehicleResultBadge result={lastUpdate?.result ?? null} />
        </span>
      }
      action={
        <>
          {lastUpdate !== null && (
            <Link
              to={routePaths.campaignDetail(lastUpdate.campaignId)}
              className={buttonClassName({ variant: 'secondary' })}
            >
              캠페인 #{lastUpdate.campaignId} 보기
            </Link>
          )}
          <Button variant="secondary" disabled={isRefreshing} onClick={onRefresh}>
            새로고침
          </Button>
        </>
      }
    >
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-4">
        <KeyValue label="차종">{vehicle.model}</KeyValue>
        <KeyValue label="HW 버전">{vehicle.hwVersion}</KeyValue>
        <KeyValue label="지역">{vehicle.region}</KeyValue>
        <KeyValue label="현재 버전">{vehicle.currentVersion}</KeyValue>
        <KeyValue label="마지막 체크인">
          {vehicle.lastSeenAt === null ? null : formatTimestamp(vehicle.lastSeenAt)}
        </KeyValue>
        <KeyValue label="상태 갱신">{formatTimestamp(vehicle.updatedAt)}</KeyValue>
        <KeyValue label="진행 상태">
          <UpdateProgressBadge
            progress={vehicle.updateProgress}
            campaignId={vehicle.progressCampaignId}
            campaignPrefix="캠페인"
          />
        </KeyValue>
        <KeyValue label="배정 Edge">
          <EdgeIdWithColor edgeId={vehicle.assignedEdgeId} edgeColors={edgeColors} />
        </KeyValue>
        <KeyValue label="다운로드 Edge">{lastUpdate?.edgeId}</KeyValue>
      </dl>
    </Card>
  );
}
