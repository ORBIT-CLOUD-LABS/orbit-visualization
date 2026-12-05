import { useId } from 'react';

import { cn } from '@/shared/lib/cn';
import { Input } from '@/shared/ui/Input';

import type { RolloutOptions, RolloutPromotion, RolloutSelection } from '../api/campaignSchemas';
import {
  prioritizes,
  type RolloutFormErrors,
  type RolloutFormField,
  type RolloutFormValues,
} from '../lib/rolloutFormValues';
import { RolloutStagesField } from './RolloutStagesField';
import { TagInput } from './TagInput';

const SELECTION_LABEL: Record<RolloutSelection, string> = {
  RATIO: '비율 (차량 ID 해시)',
  REGION_PRIORITY: '지역 우선',
  FACTORY_PRIORITY: '공장 우선',
};

const SELECTION_HELP: Record<RolloutSelection, string> = {
  RATIO: '차량 ID 해시 순서로 고르므로 단계가 바뀌어도 이미 포함된 차량은 그대로입니다',
  REGION_PRIORITY:
    '고른 지역의 차량부터 채우고, 나머지는 차량 ID 해시 순서로 채웁니다. 비율은 언제나 대상 전체 중 %입니다',
  FACTORY_PRIORITY:
    '고른 공장의 차량부터 채우고, 나머지는 차량 ID 해시 순서로 채웁니다. 비율은 언제나 대상 전체 중 %입니다',
};

const PRIORITY_INPUT: Record<
  Exclude<RolloutSelection, 'RATIO'>,
  { label: string; help: string }
> = {
  REGION_PRIORITY: {
    label: '우선할 지역',
    help: '1개 이상. 대상 지역을 정했다면 그 안의 값만 고를 수 있습니다',
  },
  FACTORY_PRIORITY: { label: '우선할 공장', help: '1개 이상. 차량에 등록된 생산 공장 기준입니다' },
};

const PROMOTION_LABEL: Record<RolloutPromotion, string> = {
  MANUAL: '수동 승격',
  AUTO: '자동 승격',
};

const PROMOTION_HELP: Record<RolloutPromotion, string> = {
  MANUAL: '관리자가 단계별 결과를 확인한 뒤 다음 단계로 승격합니다',
  AUTO: '세 조건을 모두 만족하면 다음 단계로 자동 승격합니다. 자동 승격이어도 관리자가 직접 승격할 수 있습니다',
};

const SECTION_TITLE_CLASS = 'text-sm font-medium text-fg';
const HELP_CLASS = 'text-xs text-fg-muted';

type RolloutPolicyFieldsProps = {
  options: RolloutOptions;
  values: RolloutFormValues;
  errors: RolloutFormErrors;
  onChange: <Field extends RolloutFormField>(field: Field, value: RolloutFormValues[Field]) => void;
  disabled?: boolean;
};

/** 카나리 정책 입력. 선택지와 값 범위는 서버 선택지 조회 결과를 따른다 */
export function RolloutPolicyFields({
  options,
  values,
  errors,
  onChange,
  disabled = false,
}: RolloutPolicyFieldsProps) {
  const id = useId();
  const priorityInput = values.selection === 'RATIO' ? undefined : PRIORITY_INPUT[values.selection];

  function changeSelection(selection: RolloutSelection) {
    onChange('selection', selection);
    // 지역과 공장 값은 서로 바꿔 쓸 수 없다
    if (prioritizes(selection)) {
      onChange('priorityValues', []);
    }
  }

  function numberInput(
    field:
      | 'minSuccessRate'
      | 'minPromotionReports'
      | 'minWaitMinutes'
      | 'maxFailureRate'
      | 'minHaltReports',
    label: string,
    help: string,
  ) {
    return (
      <Input
        label={label}
        required
        inputMode="numeric"
        value={values[field]}
        onChange={(event) => onChange(field, event.target.value)}
        help={help}
        error={errors[field]}
        disabled={disabled}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6 rounded-lg border border-line bg-subtle p-5">
      <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-2">
        <legend className={cn(SECTION_TITLE_CLASS, 'mb-2')}>선정 방식</legend>
        <div className="flex w-fit flex-wrap gap-1 rounded-md bg-muted p-1">
          {options.selections.map((selection) => {
            const isSelected = values.selection === selection;
            return (
              <label
                key={selection}
                className={cn(
                  'cursor-pointer rounded-sm border px-3 py-1.5 text-sm has-disabled:cursor-not-allowed',
                  'has-focus-visible:outline-2 has-focus-visible:outline-primary',
                  isSelected
                    ? 'border-line bg-surface font-medium text-fg'
                    : 'border-transparent text-fg-muted',
                )}
              >
                <input
                  type="radio"
                  name={`${id}-selection`}
                  value={selection}
                  checked={isSelected}
                  onChange={() => changeSelection(selection)}
                  className="sr-only"
                />
                {SELECTION_LABEL[selection]}
              </label>
            );
          })}
        </div>
        <p className={HELP_CLASS}>{SELECTION_HELP[values.selection]}</p>
        {priorityInput !== undefined && (
          <TagInput
            label={priorityInput.label}
            values={values.priorityValues}
            onChange={(priorityValues) => onChange('priorityValues', priorityValues)}
            help={priorityInput.help}
            error={errors.priorityValues}
            disabled={disabled}
          />
        )}
      </fieldset>

      <RolloutStagesField
        defaultStages={options.defaultStages}
        stages={values.stages}
        onChange={(stages) => onChange('stages', stages)}
        error={errors.stages}
        errorIndex={errors.stageIndex}
        disabled={disabled}
      />

      <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-2">
        <legend className={cn(SECTION_TITLE_CLASS, 'mb-2')}>승격 방식</legend>
        <div className="flex flex-wrap gap-6">
          {options.promotions.map((promotion) => (
            <label key={promotion} className="flex items-center gap-2 text-sm text-fg">
              <input
                type="radio"
                name={`${id}-promotion`}
                value={promotion}
                checked={values.promotion === promotion}
                onChange={() => onChange('promotion', promotion)}
                className="size-4 accent-primary"
              />
              {PROMOTION_LABEL[promotion]}
            </label>
          ))}
        </div>
        {values.promotion === 'AUTO' && (
          <div className="grid gap-3 md:grid-cols-3">
            {numberInput('minSuccessRate', '최소 성공률 (%)', '이 값 이상이면 승격')}
            {numberInput(
              'minPromotionReports',
              '최소 결과 보고 수 (대)',
              '현재 단계에 새로 포함된 차량 기준',
            )}
            {numberInput('minWaitMinutes', '최소 대기 시간 (분)', '단계 시작 후 최소 대기')}
          </div>
        )}
        <p className={HELP_CLASS}>{PROMOTION_HELP[values.promotion]}</p>
      </fieldset>

      <fieldset disabled={disabled} className="flex min-w-0 flex-col gap-3">
        <legend className={cn(SECTION_TITLE_CLASS, 'mb-2')}>중단 기준</legend>
        <div className="flex items-start gap-2.5">
          <input
            id={`${id}-auto-halt`}
            type="checkbox"
            checked={values.autoHalt}
            onChange={(event) => onChange('autoHalt', event.target.checked)}
            aria-describedby={`${id}-auto-halt-help`}
            className={cn(
              'relative mt-0.5 h-5 w-9 shrink-0 cursor-pointer appearance-none rounded-full bg-line transition-colors checked:bg-primary',
              'before:absolute before:top-0.5 before:left-0.5 before:size-4 before:rounded-full before:bg-surface before:transition-transform checked:before:translate-x-4',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
              'disabled:cursor-not-allowed disabled:opacity-50',
            )}
          />
          <div className="flex flex-col gap-0.5">
            <label htmlFor={`${id}-auto-halt`} className="text-sm font-medium text-fg">
              자동 중단 사용
            </label>
            <p id={`${id}-auto-halt-help`} className={HELP_CLASS}>
              결과 보고가 최소 수 이상 모였고 실패율이 기준을 넘으면 캠페인을 일시 중지합니다.
              재개는 관리자가 합니다
            </p>
          </div>
        </div>
        {values.autoHalt && (
          <div className="grid gap-3 md:grid-cols-3">
            {numberInput('maxFailureRate', '최대 실패율 (%)', '넘으면 일시 중지')}
            {numberInput('minHaltReports', '최소 결과 보고 수 (대)', '이 수 이상 모이면 판정')}
          </div>
        )}
      </fieldset>
    </div>
  );
}
