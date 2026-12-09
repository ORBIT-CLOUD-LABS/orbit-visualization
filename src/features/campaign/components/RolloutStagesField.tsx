import { useId } from 'react';

import { cn } from '@/shared/lib/cn';
import {
  FIELD,
  FIELD_FOCUS_WITHIN,
  FIELD_INACTIVE,
  FIELD_INVALID,
} from '@/shared/ui/fieldClassNames';

import type { RolloutOptions } from '../api/campaignSchemas';

const HELP =
  '단계 수를 고르면 기본 비율이 채워지고, 각 비율은 고칠 수 있습니다. 비율은 대상 전체 중 누적 %이고 마지막은 100% 고정';

type RolloutStagesFieldProps = {
  defaultStages: RolloutOptions['defaultStages'];
  /** 단계별 누적 비율(%) 입력값. 마지막 단계는 고칠 수 없다 */
  stages: readonly string[];
  onChange: (stages: string[]) => void;
  error?: string;
  /** 틀린 단계의 순번(0 부터). 없으면 단계 전체에 오류를 단다 */
  errorIndex?: number;
  disabled?: boolean;
};

/** 카나리 단계 수 선택과 단계별 누적 비율 입력 */
export function RolloutStagesField({
  defaultStages,
  stages,
  onChange,
  error,
  errorIndex,
  disabled = false,
}: RolloutStagesFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const helpId = `${id}-help`;
  const lastIndex = stages.length - 1;

  function isInvalid(index: number): boolean {
    return error !== undefined && (errorIndex === undefined || errorIndex === index);
  }

  function changeStage(index: number, value: string) {
    onChange(stages.map((stage, stageIndex) => (stageIndex === index ? value : stage)));
  }

  return (
    <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 text-sm font-medium text-fg">단계</legend>
      <fieldset className="flex flex-wrap items-center gap-2">
        <legend className="float-left mr-2 text-xs text-fg-muted">단계 수</legend>
        {defaultStages.map((preset) => {
          const isSelected = preset.stageCount === stages.length;
          return (
            <button
              key={preset.stageCount}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onChange(preset.stages.map(String))}
              className={cn(
                'h-7 rounded-full border px-3 text-xs font-medium',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                'disabled:cursor-not-allowed disabled:opacity-50',
                isSelected
                  ? 'border-primary bg-primary-soft text-primary'
                  : 'border-line bg-surface text-fg',
              )}
            >
              {preset.stageCount}단계 {preset.stages.join('·')}
            </button>
          );
        })}
      </fieldset>
      <ol className="flex flex-col gap-2">
        {stages.map((stage, index) => {
          const inputId = `${id}-stage-${index}`;
          const isLast = index === lastIndex;
          return (
            // 단계 순번 자체가 항목의 정체라 순번을 key 로 쓴다
            <li key={index} className="flex items-center gap-2">
              <label htmlFor={inputId} className="w-11 text-xs text-fg-muted">
                {index + 1}단계
              </label>
              <div
                className={cn(
                  FIELD,
                  'flex h-9 w-30 items-center gap-1 px-3',
                  FIELD_FOCUS_WITHIN,
                  isLast && FIELD_INACTIVE,
                  isInvalid(index) && FIELD_INVALID,
                )}
              >
                <input
                  id={inputId}
                  inputMode="numeric"
                  value={stage}
                  readOnly={isLast}
                  // 보이는 라벨은 "1단계" 뿐이라 화면 읽기 도구에는 단위까지 읽어 준다
                  aria-label={`${index + 1}단계 비율 (%)`}
                  aria-invalid={isInvalid(index)}
                  aria-describedby={cn(isInvalid(index) && errorId, helpId)}
                  onChange={(event) => changeStage(index, event.target.value)}
                  className="min-w-0 flex-1 bg-transparent text-sm text-fg outline-none"
                />
                <span aria-hidden="true" className="text-sm text-fg-muted">
                  %
                </span>
              </div>
              {isLast && <span className="text-xs text-fg-muted">고정 · 마지막 단계</span>}
            </li>
          );
        })}
      </ol>
      {error !== undefined && (
        <p id={errorId} className="text-xs text-danger">
          {error}
        </p>
      )}
      <p id={helpId} className="text-xs text-fg-muted">
        {HELP}
      </p>
    </fieldset>
  );
}
