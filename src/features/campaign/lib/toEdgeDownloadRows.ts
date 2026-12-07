import type { CdnEdgeStatus } from '@/shared/cdnEdge/cdnEdgeSchema';

export type EdgeDownloadRow = {
  edge: CdnEdgeStatus;
  succeeded: number;
  failed: number;
};

/** 한 캠페인의 Edge별 성공·실패 수. Edge 는 서버 순서 그대로 모두 두고, 이 캠페인 기록이 없으면 0 */
export function toEdgeDownloadRows(
  edges: readonly CdnEdgeStatus[],
  campaignId: number,
): EdgeDownloadRow[] {
  return edges.map((edge) => {
    const download = edge.downloads.find((entry) => entry.campaignId === campaignId);
    return { edge, succeeded: download?.succeeded ?? 0, failed: download?.failed ?? 0 };
  });
}
