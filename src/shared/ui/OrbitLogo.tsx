import orbitLogoUrl from '@/shared/assets/orbit-logo.png';
import { cn } from '@/shared/lib/cn';

type OrbitLogoProps = {
  /** 크기. 예: "size-7" */
  className?: string;
};

/** ORBIT 로고 마크. 옆에 "ORBIT" 글자를 함께 두므로 장식 이미지로 그린다 */
export function OrbitLogo({ className }: OrbitLogoProps) {
  return <img src={orbitLogoUrl} alt="" className={cn('shrink-0', className)} />;
}
