import { z } from 'zod';

// 서버 CampaignStatus. PAUSED 는 관리자가 멈추거나 카나리 자동 중단이 멈춘 캠페인이다
export const CAMPAIGN_STATUSES = ['ACTIVE', 'PAUSED', 'INACTIVE'] as const;

const campaignStatusSchema = z.enum(CAMPAIGN_STATUSES);

// 서버 CampaignSummaryResponse. 목록 한 항목
export const campaignSummarySchema = z.object({
  campaignId: z.number().int(),
  name: z.string(),
  model: z.string(),
  targetVersion: z.string(),
  status: campaignStatusSchema,
  startAt: z.iso.datetime(),
  endAt: z.iso.datetime(),
  createdAt: z.iso.datetime(),
});

export const campaignListSchema = z.object({
  campaigns: z.array(campaignSummarySchema),
});

// 서버 CampaignRolloutResponse 중 화면이 그리는 정책 부분. 진행 상태(currentStage 등)는 버린다.
// 서버가 방식을 늘려도 상세 화면이 깨지지 않도록 선정·승격 방식은 문자열로 받는다
const campaignRolloutSchema = z.object({
  selection: z.string(),
  /** 우선 방식에서 먼저 채우는 지역·공장. 비율 방식이면 비어 있다 */
  priorityValues: z.array(z.string()),
  /** 단계별 누적 비율(%) */
  stages: z.array(z.number().int()),
  promotion: z.string(),
  /** 수동 승격이면 null */
  autoPromotion: z
    .object({
      minSuccessRate: z.number().int(),
      minReportCount: z.number().int(),
      minWaitMinutes: z.number().int(),
    })
    .nullable(),
  /** 자동 중단을 쓰지 않으면 null */
  autoHalt: z
    .object({
      maxFailureRate: z.number().int(),
      minReportCount: z.number().int(),
    })
    .nullable(),
});

// 서버 CampaignDetailResponse. 비활성 캠페인도 같은 모양이다
export const campaignDetailSchema = z.object({
  campaignId: z.number().int(),
  name: z.string(),
  artifactId: z.number().int(),
  targetVersion: z.string(),
  target: z.object({
    model: z.string(),
    /** 비어 있으면 전체 */
    hwVersions: z.array(z.string()),
    /** 비어 있으면 전체 */
    regions: z.array(z.string()),
    /** null 이면 제한 없음 */
    currentVersionMin: z.string().nullable(),
    currentVersionMax: z.string().nullable(),
  }),
  status: campaignStatusSchema,
  startAt: z.iso.datetime(),
  endAt: z.iso.datetime(),
  createdAt: z.iso.datetime(),
  /** 카나리 정책. 정책 없이 대상 전체에 한 번에 배포하는 캠페인이면 null */
  rollout: campaignRolloutSchema.nullable(),
});

const countSchema = z.number().int().nonnegative();

// 서버 CampaignStatsResponse. inProgress = targetVehicles - succeeded - failed (대상인데 결과를 보고하지 않은 차량)
export const campaignStatsSchema = z.object({
  campaignId: z.number().int(),
  targetVehicles: countSchema,
  succeeded: countSchema,
  failed: countSchema,
  // 사유 목록이 서버에서 늘어나도 화면이 깨지지 않도록 키는 문자열로 받는다
  failureReasons: z.record(z.string(), countSchema),
  inProgress: countSchema,
});

// 서버 CampaignRegistrationResponse
export const campaignRegistrationSchema = z.object({
  campaignId: z.number().int(),
});

// 서버 ArtifactSummaryResponse 중 배포할 파일을 고르는 데 쓰는 필드. 파일 기능을 가져오지 않으려고 따로 둔다
export const artifactOptionSchema = z.object({
  artifactId: z.number().int(),
  model: z.string(),
  version: z.string(),
  keyId: z.string(),
});

export const artifactOptionListSchema = z.object({
  artifacts: z.array(artifactOptionSchema),
});

export const ROLLOUT_SELECTIONS = ['RATIO', 'REGION_PRIORITY', 'FACTORY_PRIORITY'] as const;
export const ROLLOUT_PROMOTIONS = ['MANUAL', 'AUTO'] as const;

const rolloutPromotionSchema = z.enum(ROLLOUT_PROMOTIONS);

// 서버가 선택지를 늘려도 화면이 깨지지 않도록, 이 화면이 아는 값만 남기고 나머지는 버린다
function knownValuesSchema<Value extends string>(values: readonly [Value, ...Value[]]) {
  const valueSchema = z.enum(values);
  return z.array(z.string()).transform((list) =>
    list.flatMap((value) => {
      const parsed = valueSchema.safeParse(value);
      return parsed.success ? [parsed.data] : [];
    }),
  );
}

const intSchema = z.number().int();

// 서버 RolloutOptionsResponse.NumberOption. max·defaultValue 는 없을 수 있다
const numberOptionSchema = z.object({
  min: intSchema,
  max: intSchema.nullable(),
  defaultValue: intSchema.nullable(),
});

// 서버 RolloutOptionsResponse. 카나리 정책 선택지·값 범위·기본값
export const rolloutOptionsSchema = z.object({
  selections: knownValuesSchema(ROLLOUT_SELECTIONS),
  promotions: knownValuesSchema(ROLLOUT_PROMOTIONS),
  stageCount: numberOptionSchema,
  /** 단계 누적 비율(%) 범위. 엄격 증가, 마지막 100 */
  stagePercent: numberOptionSchema,
  defaultStages: z.array(z.object({ stageCount: intSchema, stages: z.array(intSchema) })),
  // 모르는 기본값이면 서버 기본과 같은 수동 승격으로 둔다
  defaultPromotion: rolloutPromotionSchema.catch('MANUAL'),
  autoPromotion: z.object({
    minSuccessRate: numberOptionSchema,
    minReportCount: numberOptionSchema,
    minWaitMinutes: numberOptionSchema,
  }),
  /** 자동 중단은 기본으로 쓰지 않는다. 기본값은 켰을 때 채울 값 */
  autoHalt: z.object({
    maxFailureRate: numberOptionSchema,
    minReportCount: numberOptionSchema,
  }),
});

export type CampaignStatus = z.output<typeof campaignStatusSchema>;
export type CampaignSummary = z.output<typeof campaignSummarySchema>;
export type CampaignDetail = z.output<typeof campaignDetailSchema>;
export type CampaignRollout = z.output<typeof campaignRolloutSchema>;
export type CampaignStats = z.output<typeof campaignStatsSchema>;
export type CampaignRegistration = z.output<typeof campaignRegistrationSchema>;
export type ArtifactOption = z.output<typeof artifactOptionSchema>;
export type RolloutSelection = (typeof ROLLOUT_SELECTIONS)[number];
export type RolloutPromotion = z.output<typeof rolloutPromotionSchema>;
export type NumberOption = z.output<typeof numberOptionSchema>;
export type RolloutOptions = z.output<typeof rolloutOptionsSchema>;
