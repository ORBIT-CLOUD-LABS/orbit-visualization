import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import { rolloutOptionsFixture } from '@/mocks/campaignHandlers';

import { rolloutOptionsSchema, type RolloutOptions } from '../api/campaignSchemas';
import {
  createRolloutFormValues,
  type RolloutFormErrors,
  type RolloutFormField,
  type RolloutFormValues,
} from '../lib/rolloutFormValues';
import { RolloutPolicyFields } from './RolloutPolicyFields';

const defaultOptions = rolloutOptionsSchema.parse(rolloutOptionsFixture);

function Harness({
  options = defaultOptions,
  errors = {},
}: {
  options?: RolloutOptions;
  errors?: RolloutFormErrors;
}) {
  const [values, setValues] = useState(() => createRolloutFormValues(options));
  function change<Field extends RolloutFormField>(field: Field, value: RolloutFormValues[Field]) {
    setValues((previous) => ({ ...previous, [field]: value }));
  }
  return (
    <>
      <RolloutPolicyFields options={options} values={values} errors={errors} onChange={change} />
      <p>우선 {values.priorityValues.join(',')}</p>
    </>
  );
}

describe('RolloutPolicyFields', () => {
  it('서버가 내려준 선정·승격 방식만 보여 준다', () => {
    render(
      <Harness options={{ ...defaultOptions, selections: ['RATIO'], promotions: ['MANUAL'] }} />,
    );

    expect(screen.getByRole('radio', { name: '비율 (차량 ID 해시)' })).toBeChecked();
    expect(screen.queryByRole('radio', { name: '지역 우선' })).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '수동 승격' })).toBeChecked();
    expect(screen.queryByRole('radio', { name: '자동 승격' })).not.toBeInTheDocument();
  });

  it('우선 방식이면 우선할 값을 받고, 방식을 바꾸면 비운다', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    expect(screen.queryByRole('textbox', { name: '우선할 지역' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: '지역 우선' }));
    await user.type(screen.getByRole('textbox', { name: '우선할 지역' }), 'KR{Enter}');
    expect(screen.getByText('우선 KR')).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: '공장 우선' }));
    expect(screen.getByRole('textbox', { name: '우선할 공장' })).toBeInTheDocument();
    expect(screen.getByText(/^우선\s*$/)).toBeInTheDocument();
  });

  it('자동 승격·자동 중단을 고르면 조건 입력을 서버 기본값으로 보여 준다', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    expect(screen.queryByRole('textbox', { name: /최소 성공률/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /최대 실패율/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: '자동 승격' }));
    await user.click(screen.getByRole('checkbox', { name: /자동 중단 사용/ }));

    expect(screen.getByRole('textbox', { name: /최소 성공률/ })).toHaveValue('95');
    expect(screen.getByRole('textbox', { name: /최소 대기 시간/ })).toHaveValue('60');
    expect(screen.getByRole('textbox', { name: /최대 실패율/ })).toHaveValue('5');
    expect(screen.getAllByRole('textbox', { name: /최소 결과 보고 수/ })).toHaveLength(2);
  });

  it('칸마다 오류를 보여 준다', () => {
    render(<Harness errors={{ stages: '마지막 단계 비율은 100%여야 합니다', stageIndex: 2 }} />);

    expect(screen.getByRole('textbox', { name: '3단계 비율 (%)' })).toHaveAccessibleDescription(
      /마지막 단계 비율은 100%여야 합니다/,
    );
  });
});
