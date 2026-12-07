import { describe, expect, it } from 'vitest';

import { cdnEdgeStatusFixture } from '@/mocks/cdnEdgeHandlers';

import { EDGE_COLORS, edgeColorsById, withEdgeColors } from './edgeColor';

function edges(count: number) {
  return Array.from({ length: count }, (_, index) =>
    cdnEdgeStatusFixture({ edgeId: `edge-${String(index + 1)}` }),
  );
}

describe('edgeColorsById', () => {
  it('서버 설정 순서대로 첫 색부터 정한다', () => {
    const colors = edgeColorsById([
      cdnEdgeStatusFixture({ edgeId: 'edge-seoul' }),
      cdnEdgeStatusFixture({ edgeId: 'edge-daejeon' }),
      cdnEdgeStatusFixture({ edgeId: 'edge-busan' }),
    ]);

    expect([...colors]).toEqual([
      ['edge-seoul', 'edge-1'],
      ['edge-daejeon', 'edge-2'],
      ['edge-busan', 'edge-3'],
    ]);
  });

  it('색보다 Edge 가 많으면 처음 색부터 다시 쓴다', () => {
    const colors = edgeColorsById(edges(EDGE_COLORS.length + 1));

    expect(colors.get(`edge-${String(EDGE_COLORS.length + 1)}`)).toBe('edge-1');
  });

  it('목록에 없는 Edge 는 색이 없다', () => {
    expect(edgeColorsById(edges(1)).get('edge-gone')).toBeUndefined();
  });
});

describe('withEdgeColors', () => {
  it('받은 순서대로 Edge 와 구분색을 함께 돌려준다', () => {
    const [seoul, busan] = edges(2);

    expect(withEdgeColors(edges(2))).toEqual([
      { edge: seoul, color: 'edge-1' },
      { edge: busan, color: 'edge-2' },
    ]);
  });
});
