import type {
  NumberOption,
  RolloutOptions,
  RolloutPromotion,
  RolloutSelection,
} from '../api/campaignSchemas';

/** 카나리 정책 입력 상태. 숫자 칸은 입력한 문자열 그대로 들고 있는다 */
export type RolloutFormValues = {
  selection: RolloutSelection;
  /** 우선 방식에서 먼저 채울 지역·공장 */
  priorityValues: string[];
  /** 단계별 누적 비율(%). 마지막 단계는 100 고정 */
  stages: string[];
  promotion: RolloutPromotion;
  minSuccessRate: string;
  minPromotionReports: string;
  minWaitMinutes: string;
  autoHalt: boolean;
  maxFailureRate: string;
  minHaltReports: string;
};

export type RolloutFormField = keyof RolloutFormValues;

type ErrorField = Exclude<RolloutFormField, 'selection' | 'promotion' | 'autoHalt'>;

export type RolloutFormErrors = Partial<Record<ErrorField, string>> & {
  /** 틀린 단계의 순번. 0 부터 센다 */
  stageIndex?: number;
};

/** 고른 지역·공장 차량부터 채우는 방식이면 true */
export function prioritizes(selection: RolloutSelection): boolean {
  return selection !== 'RATIO';
}

/** 서버가 고를 수 있는 선정·승격 방식과 단계 기본값을 하나라도 내려줬을 때만 카나리를 고를 수 있다 */
export function canUseRollout(options: RolloutOptions): boolean {
  return (
    options.selections.length > 0 &&
    options.promotions.length > 0 &&
    options.defaultStages.length > 0
  );
}

/** 마지막 단계의 고정 비율 */
export function fullPercent(options: RolloutOptions): number {
  return options.stagePercent.max ?? 100;
}

function initialValue(option: NumberOption): string {
  return String(option.defaultValue ?? option.min);
}

/** 서버 기본값으로 채운 입력 상태. canUseRollout 이 true 일 때만 부른다 */
export function createRolloutFormValues(options: RolloutOptions): RolloutFormValues {
  const preset =
    options.defaultStages.find(
      ({ stageCount }) => stageCount === options.stageCount.defaultValue,
    ) ?? options.defaultStages[0];
  const promotion = options.promotions.includes(options.defaultPromotion)
    ? options.defaultPromotion
    : options.promotions[0];
  return {
    selection: options.selections[0] ?? 'RATIO',
    priorityValues: [],
    stages: preset?.stages.map(String) ?? [],
    promotion: promotion ?? 'MANUAL',
    minSuccessRate: initialValue(options.autoPromotion.minSuccessRate),
    minPromotionReports: initialValue(options.autoPromotion.minReportCount),
    minWaitMinutes: initialValue(options.autoPromotion.minWaitMinutes),
    autoHalt: false,
    maxFailureRate: initialValue(options.autoHalt.maxFailureRate),
    minHaltReports: initialValue(options.autoHalt.minReportCount),
  };
}
