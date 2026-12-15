import { z } from 'zod';

import { UPDATE_PROGRESSES } from '@/shared/vehicle/updateProgress';
import { UPDATE_RESULTS } from '@/shared/vehicle/updateResult';
import { vehicleLocationSchema } from '@/shared/vehicle/vehicleLocationSchema';

const instantSchema = z.iso.datetime();

/** 차량 한 대 상태 (VehicleStatusResponse). 스냅샷과 SSE `vehicles` 이벤트가 같은 형식을 쓴다 */
export const vehicleStatusSchema = z.object({
  vehicleId: z.string(),
  model: z.string(),
  currentVersion: z.string(),
  /** 체크인한 적 없으면 null */
  lastSeenAt: instantSchema.nullable(),
  /** 상태가 마지막으로 바뀐 시각. 같은 차량이 두 번 오면 이 값이 늦은 쪽을 쓴다 */
  updatedAt: instantSchema,
  campaignId: z.number().nullable(),
  lastResult: z.enum(UPDATE_RESULTS).nullable(),
  failureReason: z.string().nullable(),
  location: vehicleLocationSchema.nullable(),
  assignedEdgeId: z.string().nullable(),
  downloadedEdgeId: z.string().nullable(),
  /** 진행 상태를 알 수 없으면 null */
  updateProgress: z.enum(UPDATE_PROGRESSES).nullable(),
  /** 받거나 설치하는 중인 캠페인. campaignId(최근 결과의 캠페인)와 다르다. 업데이트 중이 아니면 null */
  progressCampaignId: z.number().nullable(),
});

/** SSE `vehicles` 이벤트의 data. 상태가 바뀐 차량 목록이다 */
export const vehicleStatusChangesSchema = z.array(vehicleStatusSchema);

/** 전체 차량 상태 스냅샷 (VehicleStatusSnapshotResponse). vehicles 는 vehicleId 오름차순 */
export const vehicleStatusSnapshotSchema = z.object({
  asOf: instantSchema,
  vehicles: z.array(vehicleStatusSchema),
});

export type VehicleStatus = z.infer<typeof vehicleStatusSchema>;
export type VehicleStatusSnapshot = z.infer<typeof vehicleStatusSnapshotSchema>;
