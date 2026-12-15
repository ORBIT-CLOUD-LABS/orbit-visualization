import { Link } from 'react-router';

import type { EdgeColor } from '@/shared/cdnEdge/edgeColor';
import { EdgeIdWithColor } from '@/shared/cdnEdge/EdgeIdWithColor';
import { routePaths } from '@/shared/config/routes';
import { formatClockTime } from '@/shared/lib/formatClockTime';
import { EMPTY_VALUE } from '@/shared/ui/emptyValue';
import { UpdateProgressBadge } from '@/shared/vehicle/UpdateProgressBadge';
import { VehicleResultBadge } from '@/shared/vehicle/VehicleResultBadge';

import type { VehicleStatus } from '../api/vehicleStatusSchema';

const COLUMNS = [
  'vehicleId',
  '차종',
  '현재 버전',
  '캠페인',
  '최근 결과',
  '진행 상태',
  '실패 사유',
  '배정 Edge',
  '다운로드 Edge',
  '마지막 체크인',
] as const;

type VehicleTableProps = {
  vehicles: readonly VehicleStatus[];
  /** 배정 Edge 칸에 붙일 Edge 구분색 */
  edgeColors: ReadonlyMap<string, EdgeColor>;
  /** 표 이름을 주는 제목 요소의 id */
  labelledBy: string;
};

function orEmpty(value: string | number | null): string | number {
  return value ?? EMPTY_VALUE;
}

export function VehicleTable({ vehicles, edgeColors, labelledBy }: VehicleTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line">
      <table aria-labelledby={labelledBy} className="w-full text-left text-sm whitespace-nowrap">
        <thead className="bg-subtle text-xs text-fg-muted">
          <tr>
            {COLUMNS.map((column) => (
              <th key={column} scope="col" className="px-4 py-3 font-medium">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line bg-surface text-fg">
          {vehicles.map((vehicle) => (
            <tr key={vehicle.vehicleId}>
              <th scope="row" className="px-4 py-3 font-mono font-normal">
                <Link
                  to={routePaths.vehicleDetail(vehicle.vehicleId)}
                  className="rounded-xs text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {vehicle.vehicleId}
                </Link>
              </th>
              <td className="px-4 py-3">{vehicle.model}</td>
              <td className="px-4 py-3 font-mono">{vehicle.currentVersion}</td>
              <td className="px-4 py-3 font-mono">{orEmpty(vehicle.campaignId)}</td>
              <td className="px-4 py-3">
                <VehicleResultBadge result={vehicle.lastResult} />
              </td>
              <td className="px-4 py-3">
                <UpdateProgressBadge
                  progress={vehicle.updateProgress}
                  campaignId={vehicle.progressCampaignId}
                />
              </td>
              <td className="px-4 py-3 font-mono">{orEmpty(vehicle.failureReason)}</td>
              <td className="px-4 py-3 font-mono">
                <EdgeIdWithColor edgeId={vehicle.assignedEdgeId} edgeColors={edgeColors} />
              </td>
              <td className="px-4 py-3 font-mono">{orEmpty(vehicle.downloadedEdgeId)}</td>
              <td className="px-4 py-3 font-mono">
                {orEmpty(formatClockTime(vehicle.lastSeenAt))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
