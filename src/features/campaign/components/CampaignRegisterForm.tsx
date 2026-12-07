import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';

import { ROUTES } from '@/shared/config/routes';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { buttonClassName } from '@/shared/ui/buttonClassName';
import { Input } from '@/shared/ui/Input';
import { LoadErrorAlert } from '@/shared/ui/LoadErrorAlert';

import type { ArtifactOption, RolloutOptions } from '../api/campaignSchemas';
import type { RegisterCampaignInput } from '../api/registerCampaign';
import type { CampaignFormErrors, CampaignFormValues } from '../lib/campaignFormSchema';
import { registerErrorMessage } from '../lib/registerErrorMessage';
import {
  canUseRollout,
  createRolloutFormValues,
  type RolloutFormErrors,
  type RolloutFormField,
  type RolloutFormValues,
} from '../lib/rolloutFormValues';
import { validateCampaignForm } from '../lib/validateCampaignForm';
import { validateRolloutForm } from '../lib/validateRolloutForm';
import { ArtifactSelect } from './ArtifactSelect';
import { DeployModeField, type DeployMode } from './DeployModeField';
import { RolloutPolicyFields } from './RolloutPolicyFields';
import { TagInput } from './TagInput';

/** 파일 선택은 목록을 불러온 뒤에 찾으므로 id 로 들고 있는다 */
type FormState = Omit<CampaignFormValues, 'artifact'> & { artifactId: number | null };
type FormField = keyof FormState;

const UTC_HELP = 'UTC 기준';

// 칸을 고치면 그 칸과 함께 맞지 않게 된 오류를 지운다
function rolloutErrorKeysOf(field: RolloutFormField): (keyof RolloutFormErrors)[] {
  switch (field) {
    case 'selection':
    case 'priorityValues':
      return ['priorityValues'];
    case 'stages':
      return ['stages', 'stageIndex'];
    case 'promotion':
    case 'autoHalt':
      return [];
    default:
      return [field];
  }
}

function canaryUnavailableReason(
  options: RolloutOptions | undefined,
  isLoadFailed: boolean,
): string | undefined {
  if (isLoadFailed) {
    return '카나리 선택지를 불러오지 못했습니다';
  }
  if (options === undefined) {
    return '카나리 선택지를 불러오는 중…';
  }
  return canUseRollout(options) ? undefined : '서버가 지원하는 카나리 방식이 없습니다';
}

type CampaignRegisterFormProps = {
  artifactOptions: readonly ArtifactOption[] | undefined;
  isArtifactsLoadFailed: boolean;
  onRetryArtifacts: () => void;
  /** 불러오기 전이거나 실패했으면 undefined */
  rolloutOptions: RolloutOptions | undefined;
  isRolloutOptionsLoadFailed: boolean;
  onRetryRolloutOptions: () => void;
  /** 처음 골라 둘 파일. 목록에 없으면 고르지 않는다 */
  initialArtifactId: number | null;
  isSubmitting: boolean;
  /** 마지막 등록 요청의 실패. 없으면 null */
  error: Error | null;
  /** 입력이 바뀔 때마다 부른다 */
  onEdit: () => void;
  onSubmit: (input: RegisterCampaignInput) => void;
};

export function CampaignRegisterForm({
  artifactOptions,
  isArtifactsLoadFailed,
  onRetryArtifacts,
  rolloutOptions,
  isRolloutOptionsLoadFailed,
  onRetryRolloutOptions,
  initialArtifactId,
  isSubmitting,
  error,
  onEdit,
  onSubmit,
}: CampaignRegisterFormProps) {
  const [values, setValues] = useState<FormState>({
    name: '',
    artifactId: initialArtifactId,
    hwVersions: [],
    regions: [],
    currentVersionMin: '',
    currentVersionMax: '',
    startAt: '',
    endAt: '',
  });
  const [errors, setErrors] = useState<CampaignFormErrors>({});
  const [deployMode, setDeployMode] = useState<DeployMode>('ALL');
  // 카나리를 처음 고를 때 서버 기본값으로 채운다. 전체 배포로 돌아가도 입력은 남겨 둔다
  const [rolloutValues, setRolloutValues] = useState<RolloutFormValues | null>(null);
  const [rolloutErrors, setRolloutErrors] = useState<RolloutFormErrors>({});
  const artifact = artifactOptions?.find(({ artifactId }) => artifactId === values.artifactId);
  const serverError = error === null ? null : registerErrorMessage(error);
  const unavailableReason = canaryUnavailableReason(rolloutOptions, isRolloutOptionsLoadFailed);
  const rollout =
    deployMode === 'CANARY' && rolloutOptions !== undefined && rolloutValues !== null
      ? { options: rolloutOptions, values: rolloutValues }
      : null;

  function change<Field extends FormField>(field: Field, value: FormState[Field]) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({
      ...previous,
      [field === 'artifactId' ? 'artifact' : field]: undefined,
    }));
    // 우선할 지역은 대상 지역 안에 있어야 하므로 대상 지역을 고치면 그 오류도 지운다
    if (field === 'regions') {
      setRolloutErrors((previous) => ({ ...previous, priorityValues: undefined }));
    }
    onEdit();
  }

  function changeDeployMode(mode: DeployMode) {
    setDeployMode(mode);
    if (mode === 'CANARY' && rolloutOptions !== undefined) {
      setRolloutValues((previous) => previous ?? createRolloutFormValues(rolloutOptions));
    }
    onEdit();
  }

  function changeRollout<Field extends RolloutFormField>(
    field: Field,
    value: RolloutFormValues[Field],
  ) {
    setRolloutValues((previous) => previous && { ...previous, [field]: value });
    setRolloutErrors((previous) => {
      const next = { ...previous };
      for (const key of rolloutErrorKeysOf(field)) {
        next[key] = undefined;
      }
      return next;
    });
    onEdit();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // 검증 스키마는 모르는 키(artifactId)를 버린다
    const campaign = validateCampaignForm({ ...values, artifact: artifact ?? null });
    const policy =
      rollout === null
        ? null
        : validateRolloutForm(rollout.values, rollout.options, values.regions);
    setErrors(campaign.success ? {} : campaign.errors);
    setRolloutErrors(policy === null || policy.success ? {} : policy.errors);
    if (!campaign.success || (policy !== null && !policy.success)) {
      return;
    }
    onSubmit(policy === null ? campaign.input : { ...campaign.input, rollout: policy.rollout });
  }

  return (
    <form
      noValidate
      aria-label="캠페인 등록"
      onSubmit={handleSubmit}
      className="flex min-w-0 flex-1 flex-col gap-5 rounded-xl border border-line bg-surface p-7"
    >
      <h2 className="text-md font-bold text-fg">기본 정보</h2>
      <Input
        label="캠페인 이름"
        required
        value={values.name}
        onChange={(event) => change('name', event.target.value)}
        placeholder="예: MODEL-A 1.1.0 배포"
        error={errors.name}
        disabled={isSubmitting}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <ArtifactSelect
          options={artifactOptions}
          isLoadFailed={isArtifactsLoadFailed}
          onRetry={onRetryArtifacts}
          value={artifact ?? null}
          onChange={(artifactId) => change('artifactId', artifactId)}
          error={errors.artifact}
          disabled={isSubmitting}
        />
        <Input
          label="목표 버전"
          required
          readOnly
          value={artifact?.version ?? ''}
          placeholder="파일을 선택하세요"
          help="선택한 파일의 버전으로 고정됩니다"
        />
      </div>

      <div className="flex flex-col gap-0.5">
        <h2 className="text-md font-bold text-fg">대상 차량 조건</h2>
        <p className="text-xs text-fg-muted">
          지역은 차량에 등록된 지역 기준이며, 차량의 현재 위치와는 관계없습니다
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Input
          label="차종"
          required
          readOnly
          value={artifact?.model ?? ''}
          placeholder="파일을 선택하세요"
          help="선택한 파일의 차종으로 고정됩니다"
        />
        <TagInput
          label="HW 버전"
          values={values.hwVersions}
          onChange={(hwVersions) => change('hwVersions', hwVersions)}
          help="비워 두면 모든 HW 버전이 대상입니다"
          error={errors.hwVersions}
          disabled={isSubmitting}
        />
        <TagInput
          label="지역"
          values={values.regions}
          onChange={(regions) => change('regions', regions)}
          help="비워 두면 모든 지역이 대상입니다"
          error={errors.regions}
          disabled={isSubmitting}
        />
        <div className="grid grid-cols-2 gap-4">
          <Input
            label="현재 버전 (최소)"
            value={values.currentVersionMin}
            onChange={(event) => change('currentVersionMin', event.target.value)}
            placeholder="제한 없음"
            error={errors.currentVersionMin}
            disabled={isSubmitting}
          />
          <Input
            label="현재 버전 (최대)"
            value={values.currentVersionMax}
            onChange={(event) => change('currentVersionMax', event.target.value)}
            placeholder="제한 없음"
            error={errors.currentVersionMax}
            disabled={isSubmitting}
          />
        </div>
      </div>

      <h2 className="text-md font-bold text-fg">적용 기간</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <Input
          type="datetime-local"
          label="시작 일시"
          required
          value={values.startAt}
          onChange={(event) => change('startAt', event.target.value)}
          help={UTC_HELP}
          error={errors.startAt}
          disabled={isSubmitting}
        />
        <Input
          type="datetime-local"
          label="종료 일시"
          required
          value={values.endAt}
          onChange={(event) => change('endAt', event.target.value)}
          help={UTC_HELP}
          error={errors.endAt}
          disabled={isSubmitting}
        />
      </div>

      <DeployModeField
        value={deployMode}
        onChange={changeDeployMode}
        canaryUnavailableReason={unavailableReason}
        disabled={isSubmitting}
      />
      {isRolloutOptionsLoadFailed && (
        <LoadErrorAlert
          message="카나리 선택지를 불러오지 못했습니다"
          onRetry={onRetryRolloutOptions}
        />
      )}
      {rollout !== null && (
        <RolloutPolicyFields
          options={rollout.options}
          values={rollout.values}
          errors={rolloutErrors}
          onChange={changeRollout}
          disabled={isSubmitting}
        />
      )}

      {serverError !== null && (
        <Alert type="error" title={serverError.title} description={serverError.description} />
      )}
      <div className="flex justify-end gap-2">
        <Link to={ROUTES.campaigns} className={buttonClassName({ variant: 'secondary' })}>
          취소
        </Link>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? '등록 중…' : '캠페인 등록'}
        </Button>
      </div>
    </form>
  );
}
