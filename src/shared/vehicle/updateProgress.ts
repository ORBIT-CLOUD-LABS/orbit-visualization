/** 차량이 보낸 업데이트 진행 상태. 알 수 없으면 null 로 받는다 */
export const UPDATE_PROGRESSES = ['IDLE', 'DOWNLOADING', 'INSTALLING'] as const;
export type UpdateProgress = (typeof UPDATE_PROGRESSES)[number];
