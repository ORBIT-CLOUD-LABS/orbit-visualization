import { useId } from 'react';

import { cn } from '@/shared/lib/cn';

export type DeployMode = 'ALL' | 'CANARY';

const MODES: readonly { mode: DeployMode; title: string; description: string }[] = [
  { mode: 'ALL', title: '전체 배포 (기본)', description: '대상 차량 전체에 한 번에 배포합니다' },
  { mode: 'CANARY', title: '카나리 배포', description: '일부 차량부터 단계별로 넓혀 배포합니다' },
];

type DeployModeFieldProps = {
  value: DeployMode;
  onChange: (mode: DeployMode) => void;
  /** 카나리를 고를 수 없는 이유. 있으면 카나리를 막고 설명 대신 보여 준다 */
  canaryUnavailableReason?: string;
  disabled?: boolean;
};

/** 전체 배포와 카나리 배포 중 고르기 */
export function DeployModeField({
  value,
  onChange,
  canaryUnavailableReason,
  disabled = false,
}: DeployModeFieldProps) {
  const id = useId();

  return (
    <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-3">
      {/* legend 는 flex 간격을 받지 않아 아래 설명과의 간격을 legend 쪽 여백으로 둔다 */}
      <legend className="mb-0.5 text-md font-bold text-fg">배포 방식</legend>
      <p className="text-xs text-fg-muted">
        고르지 않으면 지금처럼 대상 차량 전체에 한 번에 배포합니다
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {MODES.map(({ mode, title, description }) => {
          const isSelected = value === mode;
          const unavailableReason = mode === 'CANARY' ? canaryUnavailableReason : undefined;
          return (
            <label
              key={mode}
              className={cn(
                'flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border p-4',
                'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary',
                'has-disabled:cursor-not-allowed has-disabled:opacity-60',
                isSelected ? 'border-primary bg-primary-soft' : 'border-line bg-surface',
              )}
            >
              <input
                type="radio"
                name={`${id}-deploy-mode`}
                value={mode}
                checked={isSelected}
                disabled={unavailableReason !== undefined}
                onChange={() => onChange(mode)}
                className="size-4 accent-primary"
              />
              <span className="text-sm font-medium text-fg">{title}</span>
              <span className="basis-full pl-7 text-xs text-fg-muted">
                {unavailableReason ?? description}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
