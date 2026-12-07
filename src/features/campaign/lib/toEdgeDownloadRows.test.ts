import { describe, expect, it } from 'vitest';

import { cdnEdgeStatusFixture } from '@/mocks/cdnEdgeHandlers';

import { toEdgeDownloadRows } from './toEdgeDownloadRows';

describe('toEdgeDownloadRows', () => {
  it('Edge 순서대로 이 캠페인의 성공·실패 수를 꺼내고, 기록이 없는 Edge 는 0 으로 둔다', () => {
    const edges = [
      cdnEdgeStatusFixture({
        edgeId: 'edge-seoul',
        downloads: [
          { campaignId: 5, succeeded: 9, failed: 9 },
          { campaignId: 7, succeeded: 40, failed: 2 },
        ],
      }),
      cdnEdgeStatusFixture({
        edgeId: 'edge-daejeon',
        downloads: [{ campaignId: 5, succeeded: 1, failed: 1 }],
      }),
      cdnEdgeStatusFixture({
        edgeId: 'edge-busan',
        downloads: [{ campaignId: 7, succeeded: 12, failed: 3 }],
      }),
    ];

    expect(toEdgeDownloadRows(edges, 7)).toEqual([
      { edge: edges[0], succeeded: 40, failed: 2 },
      { edge: edges[1], succeeded: 0, failed: 0 },
      { edge: edges[2], succeeded: 12, failed: 3 },
    ]);
  });
});
