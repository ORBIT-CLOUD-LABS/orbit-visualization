import type { CdnEdgeStatus } from '@/shared/cdnEdge/cdnEdgeSchema';
import { EdgeHealthBadge } from '@/shared/cdnEdge/EdgeHealthBadge';
import type { QueryState } from '@/shared/lib/toQueryState';
import { Card } from '@/shared/ui/Card';
import { EmptyState } from '@/shared/ui/EmptyState';
import { LoadErrorAlert } from '@/shared/ui/LoadErrorAlert';
import { LoadingRows } from '@/shared/ui/LoadingRows';
import {
  TABLE_CELL as CELL,
  TABLE_HEAD_CELL as HEAD_CELL,
  TABLE_TEXT_CELL as TEXT_CELL,
} from '@/shared/ui/tableClassNames';

import { toEdgeDownloadRows } from '../lib/toEdgeDownloadRows';

const COLUMNS = ['Edge ID', '이름', '상태', '성공', '실패', '배정 차량 (캠페인 무관)'] as const;

type EdgeDownloadsCardProps = {
  campaignId: number;
  edges: QueryState<readonly CdnEdgeStatus[]>;
};

/** 이 캠페인 파일을 어느 Edge 에서 받아 성공·실패했는지. 배정 차량 수는 캠페인과 상관없는 Edge 전체 값이다 */
export function EdgeDownloadsCard({ campaignId, edges }: EdgeDownloadsCardProps) {
  function renderContent() {
    if (edges.status === 'pending') {
      return <LoadingRows label="Edge별 다운로드를 불러오는 중입니다" />;
    }
    if (edges.status === 'error') {
      return (
        <LoadErrorAlert
          message="Edge별 다운로드를 불러오지 못했습니다"
          errorCode={edges.errorCode}
          onRetry={edges.onRetry}
        />
      );
    }
    if (edges.data.length === 0) {
      return (
        <EmptyState
          title="등록된 CDN Edge가 없습니다"
          description="서버 설정에 Edge가 추가되면 여기에 표시됩니다"
        />
      );
    }
    return (
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full border-collapse">
          <thead className="bg-subtle">
            <tr>
              {COLUMNS.map((column) => (
                <th key={column} scope="col" className={HEAD_CELL}>
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {toEdgeDownloadRows(edges.data, campaignId).map(({ edge, succeeded, failed }) => (
              <tr key={edge.edgeId} className="border-t border-line bg-surface">
                <td className={CELL}>{edge.edgeId}</td>
                <td className={TEXT_CELL}>{edge.name}</td>
                <td className="h-12 px-4">
                  <EdgeHealthBadge healthy={edge.healthy} />
                </td>
                <td className={CELL}>{succeeded}</td>
                <td className={CELL}>{failed}</td>
                <td className={CELL}>{edge.assignedVehicles}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return <Card title="Edge별 다운로드">{renderContent()}</Card>;
}
