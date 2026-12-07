import { describe, expect, it } from 'vitest';

import { createMapPathStyles, vehicleMarkerStyle } from './createMapPathStyles';

const readToken = (token: string) => `token:${token}`;
const styles = createMapPathStyles(readToken);
const EDGE_COLORS = new Map([
  ['edge-seoul', 'edge-1'],
  ['edge-busan', 'edge-3'],
] as const);

describe('vehicleMarkerStyle', () => {
  it('배정 Edge 의 구분색으로 채운다', () => {
    expect(vehicleMarkerStyle(styles, EDGE_COLORS, 'edge-busan', 'SUCCEEDED')).toMatchObject({
      fillColor: 'token:edge-3',
      color: 'token:surface',
    });
  });

  it('최근 업데이트가 실패하면 빨간 테두리를 두른다', () => {
    expect(vehicleMarkerStyle(styles, EDGE_COLORS, 'edge-seoul', 'FAILED')).toMatchObject({
      fillColor: 'token:edge-1',
      color: 'token:danger',
      weight: 2,
    });
  });

  it('결과가 없으면 성공과 같게 그린다', () => {
    expect(vehicleMarkerStyle(styles, EDGE_COLORS, 'edge-seoul', null)).toBe(
      vehicleMarkerStyle(styles, EDGE_COLORS, 'edge-seoul', 'SUCCEEDED'),
    );
  });

  it.each([
    ['배정 Edge 가 없으면', null],
    ['지도에 없는 Edge 면', 'edge-gone'],
  ])('%s 회색이다', (_, assignedEdgeId) => {
    expect(vehicleMarkerStyle(styles, EDGE_COLORS, assignedEdgeId, null)).toMatchObject({
      fillColor: 'token:neutral',
    });
  });
});
