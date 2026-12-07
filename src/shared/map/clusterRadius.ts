/**
 * 줌에 따른 묶음 반경(px). 확대할수록 줄여 도시 단위(줌 11)부터 차량이 대부분 낱개로 보이게 한다.
 * 플러그인 기본값은 줌과 상관없이 80px 이다
 */
export function clusterRadius(zoom: number): number {
  if (zoom <= 5) return 60;
  if (zoom <= 8) return 40;
  if (zoom <= 10) return 20;
  return 10;
}
