import { describe, expect, it } from 'vitest';

import { clusterRingGradient, countClusterColors } from './clusterColorRing';

describe('countClusterColors', () => {
  it('색별 대수를 많은 순으로 센다', () => {
    expect(countClusterColors(['#a', '#b', '#b', '#c', '#b', '#c'])).toEqual([
      { color: '#b', count: 3 },
      { color: '#c', count: 2 },
      { color: '#a', count: 1 },
    ]);
  });

  it('대수가 같으면 먼저 나온 색을 앞에 둔다', () => {
    expect(countClusterColors(['#b', '#a', '#a', '#b'])).toEqual([
      { color: '#b', count: 2 },
      { color: '#a', count: 2 },
    ]);
  });

  it('trailingColor 는 가장 많아도 맨 뒤에 둔다', () => {
    expect(countClusterColors(['#gray', '#gray', '#gray', '#a'], '#gray')).toEqual([
      { color: '#a', count: 1 },
      { color: '#gray', count: 3 },
    ]);
  });
});

describe('clusterRingGradient', () => {
  it('한 색이면 고리 전체를 그 색으로 칠한다', () => {
    expect(clusterRingGradient([{ color: '#a', count: 12 }])).toBe(
      'conic-gradient(#a 0deg 360deg)',
    );
  });

  it('대수 비율대로 각도를 나눈다', () => {
    expect(
      clusterRingGradient([
        { color: '#a', count: 3 },
        { color: '#b', count: 1 },
      ]),
    ).toBe('conic-gradient(#a 0deg 270deg, #b 270deg 360deg)');
  });

  it('나누어떨어지지 않는 각도는 소수 둘째 자리까지 쓴다', () => {
    expect(
      clusterRingGradient([
        { color: '#a', count: 1 },
        { color: '#b', count: 2 },
        { color: '#c', count: 4 },
      ]),
    ).toBe('conic-gradient(#a 0deg 51.43deg, #b 51.43deg 154.29deg, #c 154.29deg 360deg)');
  });
});
