import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MapLegend } from './MapLegend';

describe('MapLegend', () => {
  it('항목 이름을 지도 범례 목록으로 보여 준다', () => {
    render(
      <MapLegend
        items={[
          {
            label: '서울',
            swatches: [
              { shape: 'square', colorClass: 'bg-edge-1' },
              { shape: 'dot', colorClass: 'bg-edge-1' },
            ],
          },
          { label: '미배정 차량', swatches: [{ shape: 'dot', colorClass: 'bg-neutral' }] },
        ]}
      />,
    );

    const legend = screen.getByRole('list', { name: '지도 범례' });
    const items = within(legend).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['서울', '미배정 차량']);
  });

  it('글자 견본은 보여 주되 화면 읽기 도구에는 항목 이름만 읽게 한다', () => {
    render(
      <MapLegend
        items={[
          {
            label: '장애 Edge',
            swatches: [{ shape: 'text', text: '이름 (장애)', colorClass: 'text-danger' }],
          },
        ]}
      />,
    );

    expect(screen.getByText('이름 (장애)').parentElement).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('listitem')).toHaveTextContent('이름 (장애)장애 Edge');
  });
});
