import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { UpdateProgressBadge } from './UpdateProgressBadge';

describe('UpdateProgressBadge', () => {
  it.each([
    ['DOWNLOADING', '다운로드 중'],
    ['INSTALLING', '설치 중'],
  ] as const)('%s 면 %s 배지 옆에 받는 중인 캠페인 번호를 보여 준다', (progress, label) => {
    render(<UpdateProgressBadge progress={progress} campaignId={7} />);

    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.getByText('#7')).toBeInTheDocument();
  });

  it('IDLE 이면 대기 배지만 보여 주고 캠페인 번호는 보여 주지 않는다', () => {
    render(<UpdateProgressBadge progress="IDLE" campaignId={7} />);

    expect(screen.getByText('대기')).toBeInTheDocument();
    expect(screen.queryByText(/#7/)).not.toBeInTheDocument();
  });

  it('업데이트 중이어도 캠페인이 없으면 배지만 보여 준다', () => {
    const { container } = render(<UpdateProgressBadge progress="DOWNLOADING" campaignId={null} />);

    expect(container).toHaveTextContent(/^다운로드 중$/);
  });

  it('진행 상태를 알 수 없으면 빈 값 기호를 보여 준다', () => {
    const { container } = render(<UpdateProgressBadge progress={null} campaignId={7} />);

    expect(container).toHaveTextContent(/^—$/);
  });

  it('campaignPrefix 를 주면 캠페인 번호 앞에 붙인다', () => {
    render(<UpdateProgressBadge progress="INSTALLING" campaignId={7} campaignPrefix="캠페인" />);

    expect(screen.getByText('캠페인 #7')).toBeInTheDocument();
  });
});
