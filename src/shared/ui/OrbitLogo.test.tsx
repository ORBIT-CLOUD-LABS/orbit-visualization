import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { OrbitLogo } from './OrbitLogo';

describe('OrbitLogo', () => {
  it('옆의 ORBIT 글자와 겹치지 않게 화면 읽기 도구가 건너뛰는 장식 이미지로 그린다', () => {
    render(<OrbitLogo />);

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByRole('presentation')).toHaveAttribute('alt', '');
  });
});
