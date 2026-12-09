import type { ReactNode } from 'react';

type StrokeIconProps = {
  /** 16x16 viewBox 기준 path */
  children: ReactNode;
};

/** 선으로 그린 16px 아이콘의 공통 틀. 선 색은 글자색(currentColor)을 따른다 */
export function StrokeIcon({ children }: StrokeIconProps) {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.33333"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}
