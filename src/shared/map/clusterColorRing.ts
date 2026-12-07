/** 묶음 고리의 한 칸. 같은 채움색 마커의 대수 */
export type ClusterRingSegment = {
  color: string;
  count: number;
};

/**
 * 마커 채움색을 색별 대수로 센다. 대수가 많은 색부터 놓고, 대수가 같으면 먼저 나온 색이 앞이다.
 * trailingColor(미배정처럼 구분색이 아닌 색)는 대수와 상관없이 맨 뒤에 둔다
 */
export function countClusterColors(
  colors: readonly string[],
  trailingColor?: string,
): ClusterRingSegment[] {
  const counts = new Map<string, number>();
  for (const color of colors) {
    counts.set(color, (counts.get(color) ?? 0) + 1);
  }
  const segments = [...counts].map(([color, count]) => ({ color, count }));
  // Array.prototype.sort 는 안정 정렬이라 대수가 같으면 처음 나온 순서가 남는다
  return segments.sort(
    (a, b) =>
      Number(a.color === trailingColor) - Number(b.color === trailingColor) || b.count - a.count,
  );
}

/** 고리 칸을 12시 방향에서 시계 방향으로 칠하는 conic-gradient 값 */
export function clusterRingGradient(segments: readonly ClusterRingSegment[]): string {
  const total = segments.reduce((sum, segment) => sum + segment.count, 0);
  let start = 0;
  const stops = segments.map(({ color, count }) => {
    const end = start + (count / total) * 360;
    const stop = `${color} ${formatDegree(start)} ${formatDegree(end)}`;
    start = end;
    return stop;
  });
  return `conic-gradient(${stops.join(', ')})`;
}

function formatDegree(value: number): string {
  return `${Number(value.toFixed(2))}deg`;
}
