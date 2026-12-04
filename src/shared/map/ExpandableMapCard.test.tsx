import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ExpandableMapCard } from './ExpandableMapCard';

function card(isExpanded: boolean, onToggleExpanded = vi.fn()) {
  return (
    <ExpandableMapCard
      title="지도"
      isExpanded={isExpanded}
      onToggleExpanded={onToggleExpanded}
      hasError={false}
    >
      <p>지도 본문</p>
    </ExpandableMapCard>
  );
}

describe('ExpandableMapCard', () => {
  it('접힌 상태에서는 크게 보기 버튼이 지도 영역을 가리키고 누르면 알린다', async () => {
    const user = userEvent.setup();
    const onToggleExpanded = vi.fn();
    render(card(false, onToggleExpanded));

    const button = screen.getByRole('button', { name: '크게 보기' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    const mapArea = document.getElementById(button.getAttribute('aria-controls') ?? '');
    expect(mapArea).toContainElement(screen.getByText('지도 본문'));

    await user.click(button);

    expect(onToggleExpanded).toHaveBeenCalledOnce();
  });

  it('펼친 상태에서는 작게 보기 버튼을 보여 준다', () => {
    render(card(true));

    expect(screen.getByRole('button', { name: '작게 보기' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });
});
