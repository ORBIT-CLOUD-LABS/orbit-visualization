import { describe, expect, it } from 'vitest';

import {
  formatRolloutAutoHalt,
  formatRolloutPromotion,
  formatRolloutSelection,
  formatRolloutStages,
} from './formatRollout';

describe('formatRolloutSelection', () => {
  it('우선 방식이면 우선할 값을 함께 쓴다', () => {
    expect(formatRolloutSelection({ selection: 'RATIO', priorityValues: [] })).toBe(
      '비율 (차량 ID 해시)',
    );
    expect(
      formatRolloutSelection({ selection: 'REGION_PRIORITY', priorityValues: ['KR', 'JP'] }),
    ).toBe('지역 우선 · KR, JP');
  });
});

describe('formatRolloutStages', () => {
  it('누적 비율을 화살표로 잇는다', () => {
    expect(formatRolloutStages([1, 10, 50, 100])).toBe('1% → 10% → 50% → 100%');
  });
});

describe('formatRolloutPromotion', () => {
  it('자동 승격이면 조건을 함께 쓴다', () => {
    expect(formatRolloutPromotion({ promotion: 'MANUAL', autoPromotion: null })).toBe('수동 승격');
    expect(
      formatRolloutPromotion({
        promotion: 'AUTO',
        autoPromotion: { minSuccessRate: 95, minReportCount: 10, minWaitMinutes: 60 },
      }),
    ).toBe('자동 승격 · 성공률 95% 이상 · 결과 보고 10대 이상 · 60분 대기');
  });
});

describe('formatRolloutAutoHalt', () => {
  it('자동 중단을 쓰지 않으면 사용 안 함으로 쓴다', () => {
    expect(formatRolloutAutoHalt(null)).toBe('사용 안 함');
    expect(formatRolloutAutoHalt({ maxFailureRate: 5, minReportCount: 10 })).toBe(
      '실패율 5% 초과 시 일시 중지 (결과 보고 10대 이상)',
    );
  });
});
