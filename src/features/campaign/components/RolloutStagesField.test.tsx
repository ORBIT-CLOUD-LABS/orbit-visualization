import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import { rolloutOptionsFixture } from '@/mocks/campaignHandlers';

import { RolloutStagesField } from './RolloutStagesField';

const { defaultStages } = rolloutOptionsFixture;

function Harness({ error, errorIndex }: { error?: string; errorIndex?: number }) {
  const [stages, setStages] = useState(['1', '10', '100']);
  return (
    <>
      <RolloutStagesField
        defaultStages={defaultStages}
        stages={stages}
        onChange={setStages}
        error={error}
        errorIndex={errorIndex}
      />
      <p>값 {stages.join(',')}</p>
    </>
  );
}

describe('RolloutStagesField', () => {
  it('단계 수를 고르면 기본 비율로 채우고, 마지막 단계는 고칠 수 없다', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    expect(screen.getByRole('button', { name: '3단계 1·10·100' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(screen.getByRole('button', { name: '5단계 1·5·20·50·100' }));

    expect(screen.getByText('값 1,5,20,50,100')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: '5단계 비율 (%)' })).toHaveAttribute('readonly');
  });

  it('단계 비율을 고친다', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    const second = screen.getByRole('textbox', { name: '2단계 비율 (%)' });
    await user.clear(second);
    await user.type(second, '30');

    expect(screen.getByText('값 1,30,100')).toBeInTheDocument();
  });

  it('틀린 단계에만 오류를 달고 문구로 알려 준다', () => {
    render(<Harness error="2단계 비율(10%)은 1단계(50%)보다 커야 합니다" errorIndex={1} />);

    const second = screen.getByRole('textbox', { name: '2단계 비율 (%)' });
    expect(second).toBeInvalid();
    expect(second).toHaveAccessibleDescription(/2단계 비율\(10%\)은 1단계\(50%\)보다 커야 합니다/);
    expect(screen.getByRole('textbox', { name: '1단계 비율 (%)' })).toBeValid();
  });
});
