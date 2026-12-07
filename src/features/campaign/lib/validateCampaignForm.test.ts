import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CampaignFormValues } from './campaignFormSchema';
import { validateCampaignForm } from './validateCampaignForm';

const artifact = { artifactId: 12, model: 'MODEL-A', version: '1.1.0', keyId: 'v1' };

const valid: CampaignFormValues = {
  name: ' MODEL-A 1.1.0 배포 ',
  artifact,
  hwVersions: ['HW1', 'HW2'],
  regions: [],
  currentVersionMin: '1.0.0',
  currentVersionMax: '',
  startAt: '2026-10-28T00:00',
  endAt: '2026-11-28T00:00',
};

function errorsOf(values: Partial<CampaignFormValues>) {
  const result = validateCampaignForm({ ...valid, ...values });
  return result.success ? {} : result.errors;
}

describe('validateCampaignForm', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('고른 파일의 차종·버전과 브라우저 시간대로 읽은 시각으로 요청 값을 만든다', () => {
    expect(validateCampaignForm(valid)).toEqual({
      success: true,
      input: {
        name: 'MODEL-A 1.1.0 배포',
        artifactId: 12,
        targetVersion: '1.1.0',
        target: {
          model: 'MODEL-A',
          hwVersions: ['HW1', 'HW2'],
          regions: [],
          currentVersionMin: '1.0.0',
          currentVersionMax: null,
        },
        startAt: new Date(2026, 9, 28, 0, 0).toISOString(),
        endAt: new Date(2026, 10, 28, 0, 0).toISOString(),
      },
    });
  });

  it('입력한 일시를 브라우저 시간대로 읽어 UTC 로 보낸다', () => {
    vi.stubEnv('TZ', 'Asia/Seoul');
    const result = validateCampaignForm(valid);

    expect(result.success && result.input).toMatchObject({
      startAt: '2026-10-27T15:00:00.000Z',
      endAt: '2026-11-27T15:00:00.000Z',
    });
  });

  it('필수값이 비면 칸마다 알려 준다', () => {
    expect(errorsOf({ name: ' ', artifact: null, startAt: '', endAt: '' })).toMatchObject({
      name: '캠페인 이름을 입력하세요',
      artifact: '배포할 파일을 선택하세요',
      startAt: '시작 일시를 입력하세요',
      endAt: '종료 일시를 입력하세요',
    });
  });

  it('이름은 100자까지 받는다', () => {
    expect(errorsOf({ name: '가'.repeat(100) }).name).toBeUndefined();
    expect(errorsOf({ name: '가'.repeat(101) }).name).toBe('100자 이하로 입력하세요');
  });

  it.each(['v1.0', '1.0.', '1.0-beta'])('현재 버전 %s 는 거절한다', (version) => {
    expect(errorsOf({ currentVersionMin: version }).currentVersionMin).toBe(
      '숫자와 점으로 입력하세요 (예: 1.0.1)',
    );
  });

  it('최소 버전이 최대 버전보다 크면 거절한다. 자리마다 숫자로 비교한다', () => {
    expect(
      errorsOf({ currentVersionMin: '1.0.10', currentVersionMax: '1.0.9' }).currentVersionMax,
    ).toBe('최대 버전은 최소 버전보다 작을 수 없습니다');
    expect(
      errorsOf({ currentVersionMin: '1.0.9', currentVersionMax: '1.0.10' }).currentVersionMax,
    ).toBeUndefined();
  });

  it('종료 일시가 시작 일시보다 늦지 않으면 다른 칸 오류와 함께 알려 준다', () => {
    expect(errorsOf({ name: '', endAt: '2026-10-28T00:00' })).toMatchObject({
      name: '캠페인 이름을 입력하세요',
      endAt: '종료 일시는 시작 일시보다 늦어야 합니다',
    });
  });

  it('없는 날짜는 다른 날로 옮기지 않고 거절한다', () => {
    expect(errorsOf({ startAt: '2026-02-30T00:00' }).startAt).toBe('날짜와 시각을 모두 입력하세요');
  });

  it('서머타임으로 건너뛴 시각은 거절한다', () => {
    vi.stubEnv('TZ', 'America/New_York');

    expect(errorsOf({ startAt: '2026-03-08T02:30' }).startAt).toBe('날짜와 시각을 모두 입력하세요');
  });

  it('HW 버전·지역은 50자까지 받는다', () => {
    expect(errorsOf({ regions: ['K'.repeat(51)] }).regions).toBe('50자 이하로 입력하세요');
  });
});
