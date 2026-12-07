import { z } from 'zod';

import { formatDateTimeLocalValue } from '@/shared/lib/formatDateTime';

import type { ArtifactOption } from '../api/campaignSchemas';

const MAX_NAME_LENGTH = 100;
const MAX_TEXT_LENGTH = 50;
// 서버 DottedVersion 형식. 한 자리는 9자까지
const VERSION_PATTERN = /^\d{1,9}(\.\d{1,9})*$/;
// <input type="datetime-local"> 값. 초는 받지 않는다
const DATE_TIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/**
 * datetime-local 값을 브라우저 시간대의 시각으로 읽는다.
 * Date 는 없는 날짜(2월 30일)나 서머타임으로 건너뛴 시각을 다른 시각으로 옮겨 읽으므로,
 * 읽은 시각을 다시 쓴 값이 입력과 같을 때만 받는다
 */
function parseLocalDateTime(value: string): Date | null {
  if (!DATE_TIME_PATTERN.test(value)) return null;
  // 오프셋 없는 날짜·시각 문자열은 브라우저 시간대로 읽힌다
  const date = new Date(value);
  return formatDateTimeLocalValue(date) === value ? date : null;
}

const versionBoundSchema = z
  .string()
  .trim()
  .max(MAX_TEXT_LENGTH, `${MAX_TEXT_LENGTH}자 이하로 입력하세요`)
  .refine(
    (version) => version === '' || VERSION_PATTERN.test(version),
    '숫자와 점으로 입력하세요 (예: 1.0.1)',
  );

const tagsSchema = z.array(
  z.string().trim().min(1).max(MAX_TEXT_LENGTH, `${MAX_TEXT_LENGTH}자 이하로 입력하세요`),
);

function dateTimeSchema(emptyMessage: string) {
  return z
    .string()
    .min(1, emptyMessage)
    .transform((value, ctx) => {
      const date = parseLocalDateTime(value);
      if (date === null) {
        ctx.issues.push({ code: 'custom', message: '날짜와 시각을 모두 입력하세요', input: value });
        return z.NEVER;
      }
      // 서버는 UTC ISO 로 받는다
      return date.toISOString();
    });
}

/**
 * 캠페인 등록 입력 칸마다의 검증. 서버 RegisterCampaignRequest·값 객체 규칙과 맞춘다.
 * 두 칸을 함께 보는 규칙(버전 범위, 기간 순서)은 validateCampaignForm 이 검사한다.
 */
export const campaignFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, '캠페인 이름을 입력하세요')
    .max(MAX_NAME_LENGTH, `${MAX_NAME_LENGTH}자 이하로 입력하세요`),
  artifact: z.custom<ArtifactOption>((value) => value !== null, '배포할 파일을 선택하세요'),
  hwVersions: tagsSchema,
  regions: tagsSchema,
  currentVersionMin: versionBoundSchema,
  currentVersionMax: versionBoundSchema,
  startAt: dateTimeSchema('시작 일시를 입력하세요'),
  endAt: dateTimeSchema('종료 일시를 입력하세요'),
});

/** 화면 입력 상태. 파일을 고르기 전에는 artifact 가 null */
export type CampaignFormValues = Omit<z.input<typeof campaignFormSchema>, 'artifact'> & {
  artifact: ArtifactOption | null;
};
export type CampaignFormErrors = Partial<Record<keyof CampaignFormValues, string>>;
