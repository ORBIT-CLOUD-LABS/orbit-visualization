import { describe, expect, it } from 'vitest';

import { rolloutPromotionLabel, rolloutSelectionLabel } from './rolloutLabels';

describe('rolloutLabels', () => {
  it('아는 방식은 표시 이름으로 바꾼다', () => {
    expect(rolloutSelectionLabel('FACTORY_PRIORITY')).toBe('공장 우선');
    expect(rolloutPromotionLabel('AUTO')).toBe('자동 승격');
  });

  it('모르는 방식은 서버 값을 그대로 쓴다', () => {
    expect(rolloutSelectionLabel('VEHICLE_LIST')).toBe('VEHICLE_LIST');
    expect(rolloutPromotionLabel('SCHEDULED')).toBe('SCHEDULED');
  });
});
