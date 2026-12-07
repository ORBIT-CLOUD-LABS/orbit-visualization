import { describe, expect, it } from 'vitest';

import { rolloutOptionsFixture } from '@/mocks/campaignHandlers';

import { rolloutOptionsSchema } from '../api/campaignSchemas';
import { createRolloutFormValues, type RolloutFormValues } from './rolloutFormValues';
import { validateRolloutForm } from './validateRolloutForm';

const options = rolloutOptionsSchema.parse(rolloutOptionsFixture);
const defaults = createRolloutFormValues(options);

function validate(values: Partial<RolloutFormValues>, targetRegions: string[] = []) {
  return validateRolloutForm({ ...defaults, ...values }, options, targetRegions);
}

function errorsOf(values: Partial<RolloutFormValues>, targetRegions: string[] = []) {
  const result = validate(values, targetRegions);
  return result.success ? {} : result.errors;
}

describe('createRolloutFormValues', () => {
  it('서버 기본값으로 채우고 자동 중단은 끈다', () => {
    expect(defaults).toEqual({
      selection: 'RATIO',
      priorityValues: [],
      stages: ['1', '10', '100'],
      promotion: 'MANUAL',
      minSuccessRate: '95',
      minPromotionReports: '10',
      minWaitMinutes: '60',
      autoHalt: false,
      maxFailureRate: '5',
      minHaltReports: '10',
    });
  });
});

describe('validateRolloutForm', () => {
  it('비율·수동 승격이면 쓰지 않는 조건은 빼고 보낸다', () => {
    expect(validate({})).toEqual({
      success: true,
      rollout: { selection: 'RATIO', stages: [1, 10, 100], promotion: 'MANUAL' },
    });
  });

  it('우선 방식·자동 승격·자동 중단이면 조건을 모두 담는다', () => {
    expect(
      validate(
        {
          selection: 'REGION_PRIORITY',
          priorityValues: ['KR'],
          stages: ['5', '30', '60', '100'],
          promotion: 'AUTO',
          minWaitMinutes: ' 0 ',
          autoHalt: true,
        },
        ['KR', 'JP'],
      ),
    ).toEqual({
      success: true,
      rollout: {
        selection: 'REGION_PRIORITY',
        priorityValues: ['KR'],
        stages: [5, 30, 60, 100],
        promotion: 'AUTO',
        autoPromotion: { minSuccessRate: 95, minReportCount: 10, minWaitMinutes: 0 },
        autoHalt: { maxFailureRate: 5, minReportCount: 10 },
      },
    });
  });

  it.each([
    [['1', '50', '10', '100'], 2, '3단계 비율(10%)은 2단계(50%)보다 커야 합니다'],
    [['1', '1', '100'], 1, '2단계 비율(1%)은 1단계(1%)보다 커야 합니다'],
    [['0', '10', '100'], 0, '1단계 비율은 1~100 사이 정수로 입력하세요'],
    [['1', '', '100'], 1, '2단계 비율은 1~100 사이 정수로 입력하세요'],
    [['1', '10.5', '100'], 1, '2단계 비율은 1~100 사이 정수로 입력하세요'],
    [['1', '10', '90'], 2, '마지막 단계 비율은 100%여야 합니다'],
  ])('단계 %j 는 %i 번째 칸을 알려 준다', (stages, stageIndex, message) => {
    expect(errorsOf({ stages })).toEqual({ stages: message, stageIndex });
  });

  it('단계 수가 범위를 벗어나면 알려 준다', () => {
    expect(errorsOf({ stages: ['50', '100'] })).toEqual({ stages: '단계는 3~5개여야 합니다' });
  });

  it.each([
    ['REGION_PRIORITY', '우선할 지역을 하나 이상 입력하세요'],
    ['FACTORY_PRIORITY', '우선할 공장을 하나 이상 입력하세요'],
  ] as const)('%s 는 우선할 값이 있어야 한다', (selection, message) => {
    expect(errorsOf({ selection })).toEqual({ priorityValues: message });
  });

  it('우선할 지역은 대상 지역 안에 있어야 한다. 대상이 비어 있으면 전체다', () => {
    const values: Partial<RolloutFormValues> = {
      selection: 'REGION_PRIORITY',
      priorityValues: ['US'],
    };

    expect(errorsOf(values, ['KR'])).toEqual({
      priorityValues: '대상 지역에 있는 값만 우선할 수 있습니다',
    });
    expect(validate(values).success).toBe(true);
  });

  it('비율 방식이면 남아 있는 우선할 값을 보내지 않는다', () => {
    expect(validate({ priorityValues: ['KR'] })).toMatchObject({
      success: true,
      rollout: { selection: 'RATIO' },
    });
    expect(validate({ priorityValues: ['KR'] })).not.toHaveProperty('rollout.priorityValues');
  });

  it('자동 승격·자동 중단 값은 서버가 준 범위로 검증한다', () => {
    expect(
      errorsOf({
        promotion: 'AUTO',
        minSuccessRate: '101',
        minPromotionReports: '0',
        minWaitMinutes: '-1',
        autoHalt: true,
        maxFailureRate: '100',
        minHaltReports: '99999999999',
      }),
    ).toEqual({
      minSuccessRate: '1~100 사이 정수로 입력하세요',
      minPromotionReports: '1 이상 정수로 입력하세요',
      minWaitMinutes: '0 이상 정수로 입력하세요',
      maxFailureRate: '0~99 사이 정수로 입력하세요',
      minHaltReports: '1 이상 정수로 입력하세요',
    });
  });

  it('쓰지 않는 조건의 값은 틀려도 검증하지 않는다', () => {
    expect(validate({ minSuccessRate: '', maxFailureRate: 'x' }).success).toBe(true);
  });
});
