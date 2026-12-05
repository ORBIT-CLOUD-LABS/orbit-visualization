import type { CampaignRollout } from '../api/campaignSchemas';
import { rolloutPromotionLabel, rolloutSelectionLabel } from './rolloutLabels';

/** 선정 방식과 우선할 값. 예: "지역 우선 · KR, JP" */
export function formatRolloutSelection({
  selection,
  priorityValues,
}: Pick<CampaignRollout, 'selection' | 'priorityValues'>): string {
  const label = rolloutSelectionLabel(selection);
  return priorityValues.length === 0 ? label : `${label} · ${priorityValues.join(', ')}`;
}

/** 단계별 누적 비율. 예: "1% → 10% → 100%" */
export function formatRolloutStages(stages: readonly number[]): string {
  return stages.map((percent) => `${percent}%`).join(' → ');
}

/** 승격 방식과 자동 승격 조건. 예: "자동 승격 · 성공률 95% 이상 · 결과 보고 10대 이상 · 60분 대기" */
export function formatRolloutPromotion({
  promotion,
  autoPromotion,
}: Pick<CampaignRollout, 'promotion' | 'autoPromotion'>): string {
  const label = rolloutPromotionLabel(promotion);
  if (autoPromotion === null) {
    return label;
  }
  const { minSuccessRate, minReportCount, minWaitMinutes } = autoPromotion;
  return `${label} · 성공률 ${minSuccessRate}% 이상 · 결과 보고 ${minReportCount}대 이상 · ${minWaitMinutes}분 대기`;
}

/** 자동 중단 기준. 예: "실패율 5% 초과 시 일시 중지 (결과 보고 10대 이상)" */
export function formatRolloutAutoHalt(autoHalt: CampaignRollout['autoHalt']): string {
  if (autoHalt === null) {
    return '사용 안 함';
  }
  return `실패율 ${autoHalt.maxFailureRate}% 초과 시 일시 중지 (결과 보고 ${autoHalt.minReportCount}대 이상)`;
}
