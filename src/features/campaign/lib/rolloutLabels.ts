import {
  ROLLOUT_PROMOTIONS,
  ROLLOUT_SELECTIONS,
  type RolloutPromotion,
  type RolloutSelection,
} from '../api/campaignSchemas';

const SELECTION_LABEL: Record<RolloutSelection, string> = {
  RATIO: '비율 (차량 ID 해시)',
  REGION_PRIORITY: '지역 우선',
  FACTORY_PRIORITY: '공장 우선',
};

const PROMOTION_LABEL: Record<RolloutPromotion, string> = {
  MANUAL: '수동 승격',
  AUTO: '자동 승격',
};

function isRolloutSelection(value: string): value is RolloutSelection {
  return ROLLOUT_SELECTIONS.some((selection) => selection === value);
}

function isRolloutPromotion(value: string): value is RolloutPromotion {
  return ROLLOUT_PROMOTIONS.some((promotion) => promotion === value);
}

/** 선정 방식 표시 이름. 화면이 모르는 방식이면 서버 값을 그대로 쓴다 */
export function rolloutSelectionLabel(selection: string): string {
  return isRolloutSelection(selection) ? SELECTION_LABEL[selection] : selection;
}

/** 승격 방식 표시 이름. 화면이 모르는 방식이면 서버 값을 그대로 쓴다 */
export function rolloutPromotionLabel(promotion: string): string {
  return isRolloutPromotion(promotion) ? PROMOTION_LABEL[promotion] : promotion;
}
