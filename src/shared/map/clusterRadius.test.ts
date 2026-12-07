import { describe, expect, it } from 'vitest';

import { clusterRadius } from './clusterRadius';

describe('clusterRadius', () => {
  it.each([
    [2, 60],
    [5, 60],
    [6, 40],
    [8, 40],
    [9, 20],
    [10, 20],
    [11, 10],
    [18, 10],
  ])('줌 %i 에서 반경 %ipx', (zoom, radius) => {
    expect(clusterRadius(zoom)).toBe(radius);
  });
});
