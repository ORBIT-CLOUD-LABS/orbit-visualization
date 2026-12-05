import type { NumberOption, RolloutOptions } from '../api/campaignSchemas';
import type { RolloutInput } from '../api/registerCampaign';
import {
  fullPercent,
  prioritizes,
  type RolloutFormErrors,
  type RolloutFormValues,
} from './rolloutFormValues';

type RolloutFormResult =
  { success: true; rollout: RolloutInput } | { success: false; errors: RolloutFormErrors };

const INTEGER_PATTERN = /^\d+$/;
// 서버는 Integer 로 받는다. 상한이 없는 값도 이를 넘으면 요청 본문을 읽지 못한다
const SERVER_INT_MAX = 2_147_483_647;

function rangeMessage({ min, max }: NumberOption): string {
  return max === null ? `${min} 이상 정수로 입력하세요` : `${min}~${max} 사이 정수로 입력하세요`;
}

function parseInRange(value: string, option: NumberOption): number | null {
  const trimmed = value.trim();
  if (!INTEGER_PATTERN.test(trimmed)) {
    return null;
  }
  const parsed = Number(trimmed);
  const max = option.max ?? SERVER_INT_MAX;
  return parsed >= option.min && parsed <= max ? parsed : null;
}

/**
 * 카나리 정책 입력을 서버 규칙(선택지 조회 API 가 내려준 범위)으로 검증한다.
 * @param targetRegions 캠페인 대상 지역. 비어 있으면 전체라 우선할 지역을 제한하지 않는다
 */
export function validateRolloutForm(
  values: RolloutFormValues,
  options: RolloutOptions,
  targetRegions: readonly string[],
): RolloutFormResult {
  const errors: RolloutFormErrors = {};

  // 틀리면 errors 에 적고 0 을 돌려준다. errors 가 하나라도 있으면 요청 값은 버린다
  function readNumber(
    field:
      | 'minSuccessRate'
      | 'minPromotionReports'
      | 'minWaitMinutes'
      | 'maxFailureRate'
      | 'minHaltReports',
    option: NumberOption,
  ): number {
    const parsed = parseInRange(values[field], option);
    if (parsed === null) {
      errors[field] = rangeMessage(option);
      return 0;
    }
    return parsed;
  }

  function readStages(): number[] {
    const { stageCount, stagePercent } = options;
    const count = values.stages.length;
    if (count < stageCount.min || (stageCount.max !== null && count > stageCount.max)) {
      errors.stages =
        stageCount.max === null
          ? `단계는 ${stageCount.min}개 이상이어야 합니다`
          : `단계는 ${stageCount.min}~${stageCount.max}개여야 합니다`;
      return [];
    }
    const stages: number[] = [];
    for (const [index, value] of values.stages.entries()) {
      const percent = parseInRange(value, stagePercent);
      const previous = stages.at(-1) ?? 0;
      if (percent === null) {
        errors.stages = `${index + 1}단계 비율은 ${rangeMessage(stagePercent)}`;
      } else if (percent <= previous) {
        errors.stages = `${index + 1}단계 비율(${percent}%)은 ${index}단계(${previous}%)보다 커야 합니다`;
      } else if (index === count - 1 && percent !== fullPercent(options)) {
        errors.stages = `마지막 단계 비율은 ${fullPercent(options)}%여야 합니다`;
      } else {
        stages.push(percent);
        continue;
      }
      errors.stageIndex = index;
      return [];
    }
    return stages;
  }

  function checkPriorityValues() {
    if (values.priorityValues.length === 0) {
      errors.priorityValues = `우선할 ${values.selection === 'REGION_PRIORITY' ? '지역' : '공장'}을 하나 이상 입력하세요`;
    } else if (
      values.selection === 'REGION_PRIORITY' &&
      targetRegions.length > 0 &&
      !values.priorityValues.every((region) => targetRegions.includes(region))
    ) {
      errors.priorityValues = '대상 지역에 있는 값만 우선할 수 있습니다';
    }
  }

  const isPriority = prioritizes(values.selection);
  if (isPriority) {
    checkPriorityValues();
  }
  const rollout: RolloutInput = {
    selection: values.selection,
    ...(isPriority && { priorityValues: values.priorityValues }),
    stages: readStages(),
    promotion: values.promotion,
    ...(values.promotion === 'AUTO' && {
      autoPromotion: {
        minSuccessRate: readNumber('minSuccessRate', options.autoPromotion.minSuccessRate),
        minReportCount: readNumber('minPromotionReports', options.autoPromotion.minReportCount),
        minWaitMinutes: readNumber('minWaitMinutes', options.autoPromotion.minWaitMinutes),
      },
    }),
    ...(values.autoHalt && {
      autoHalt: {
        maxFailureRate: readNumber('maxFailureRate', options.autoHalt.maxFailureRate),
        minReportCount: readNumber('minHaltReports', options.autoHalt.minReportCount),
      },
    }),
  };
  return Object.keys(errors).length === 0 ? { success: true, rollout } : { success: false, errors };
}
