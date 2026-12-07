import { describe, expect, it } from 'vitest';

import type { CdnEdgeStatus } from '@/shared/cdnEdge/cdnEdgeSchema';

import { toEdgeDownloadRows } from './toEdgeDownloadRows';

function edge(edgeId: string, downloads: CdnEdgeStatus['downloads']): CdnEdgeStatus {
  return {
    edgeId,
    name: edgeId,
    latitude: 37.5,
    longitude: 127,
    healthy: true,
    assignedVehicles: 10,
    downloads,
  };
}

describe('toEdgeDownloadRows', () => {
  it('Edge 순서대로 이 캠페인의 성공·실패 수를 꺼낸다', () => {
    const edges = [
      edge('edge-seoul', [
        { campaignId: 5, succeeded: 9, failed: 9 },
        { campaignId: 7, succeeded: 40, failed: 2 },
      ]),
      edge('edge-busan', [{ campaignId: 7, succeeded: 12, failed: 3 }]),
    ];

    expect(toEdgeDownloadRows(edges, 7)).toEqual([
      { edge: edges[0], succeeded: 40, failed: 2 },
      { edge: edges[1], succeeded: 12, failed: 3 },
    ]);
  });

  it('이 캠페인 기록이 없는 Edge 는 0 으로 둔다', () => {
    const edges = [edge('edge-daejeon', [{ campaignId: 5, succeeded: 1, failed: 1 }])];

    expect(toEdgeDownloadRows(edges, 7)).toEqual([{ edge: edges[0], succeeded: 0, failed: 0 }]);
  });
});
