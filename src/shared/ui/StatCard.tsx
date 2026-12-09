import type { ReactNode } from 'react';

import { cn } from '@/shared/lib/cn';

type StatCardProps = {
  label: string;
  value: ReactNode;
  /** 값 아래 보조 문구 */
  sub?: ReactNode;
  className?: string;
};

export function StatCard({ label, value, sub, className }: StatCardProps) {
  return (
    <div className={cn('flex flex-col gap-2 rounded-3xl bg-surface px-6 py-5', className)}>
      <p className="text-xs font-medium text-fg-muted">{label}</p>
      <p className="text-4xl font-bold text-fg">{value}</p>
      {sub !== undefined && <p className="text-xs text-fg-muted">{sub}</p>}
    </div>
  );
}
