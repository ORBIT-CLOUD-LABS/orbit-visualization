// 입력칸·Select·태그 입력처럼 채움형 칸이 함께 쓰는 스타일. 크기와 여백은 쓰는 쪽에서 더한다
/** 칸 바탕. 테두리는 투명하게 두어 상태가 바뀌어도 크기가 그대로다 */
export const FIELD = 'rounded-lg border border-transparent bg-muted';
/** 칸 자체가 입력 요소일 때의 포커스 */
export const FIELD_FOCUS =
  'focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-primary';
/** 입력 요소를 감싼 칸일 때의 포커스 */
export const FIELD_FOCUS_WITHIN =
  'focus-within:outline-2 focus-within:-outline-offset-1 focus-within:outline-primary';
/** 비활성·고정 칸. 채움 대신 테두리로 그려 bg-subtle 패널 안에서도 칸이 보이게 한다 */
export const FIELD_INACTIVE = 'border-line bg-surface';
/** FIELD_INACTIVE 를 :disabled 에 거는 형태 */
export const FIELD_DISABLED =
  'disabled:cursor-not-allowed disabled:border-line disabled:bg-surface disabled:text-fg-muted';
export const FIELD_INVALID = 'border-line-danger';
