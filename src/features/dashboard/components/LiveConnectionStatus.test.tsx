import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { SseConnectionStatus } from '@/shared/api/sseClient';

import { LiveConnectionStatus } from './LiveConnectionStatus';

describe('LiveConnectionStatus', () => {
  it.each<[SseConnectionStatus, string]>([
    ['connecting', '연결 중'],
    ['connected', '실시간 연결됨'],
    ['reconnecting', '재연결 중'],
    ['disconnected', '실시간 연결 끊김'],
  ])('%s 상태면 "%s" 를 보여 준다', (status, label) => {
    render(<LiveConnectionStatus status={status} lastUpdatedAt={null} lastReceivedAt={null} />);

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it('마지막 갱신과 연결 확인 시각을 HH:mm:ss 로 따로 보여 준다', () => {
    const lastUpdatedAt = new Date(2026, 10, 24, 10, 0, 31).getTime();
    const lastReceivedAt = new Date(2026, 10, 24, 10, 0, 46).getTime();

    render(
      <LiveConnectionStatus
        status="connected"
        lastUpdatedAt={lastUpdatedAt}
        lastReceivedAt={lastReceivedAt}
      />,
    );

    expect(screen.getByText(/^마지막 갱신/)).toHaveTextContent('마지막 갱신 10:00:31');
    expect(screen.getByText(/^연결 확인/)).toHaveTextContent('연결 확인 10:00:46');
  });

  it('아직 받은 것이 없으면 마지막 갱신과 연결 확인을 — 로 보여 준다', () => {
    render(<LiveConnectionStatus status="connecting" lastUpdatedAt={null} lastReceivedAt={null} />);

    expect(screen.getByText(/^마지막 갱신/)).toHaveTextContent('마지막 갱신 —');
    expect(screen.getByText(/^연결 확인/)).toHaveTextContent('연결 확인 —');
  });
});
