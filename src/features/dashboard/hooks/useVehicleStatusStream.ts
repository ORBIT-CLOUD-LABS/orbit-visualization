import { useCallback, useEffect, useRef, useState } from 'react';

import { sseClient, type SseConnection, type SseConnectionStatus } from '@/shared/api/sseClient';

import { vehicleStatusChangesSchema, type VehicleStatus } from '../api/vehicleStatusSchema';

const STREAM_PATH = '/dashboard/vehicles/stream';
const VEHICLES_EVENT = 'vehicles';

export type VehicleStatusStream = {
  status: SseConnectionStatus;
  /** 첫 연결 시도가 끝났는지(연결됐거나 실패했는지). 다시 연결하는 중에도 true 로 남는다 */
  hasOpened: boolean;
  /**
   * 스트림에서 keep-alive 나 이벤트를 마지막으로 받은 시각(ms). 아직 받지 못했으면 null.
   * 데이터가 바뀐 시각이 아니라 연결이 살아 있음을 확인한 시각이다
   */
  lastReceivedAt: number | null;
  /** 끊긴(disconnected) 뒤 사용자가 다시 연결할 때 부른다 */
  reconnect: () => void;
};

/**
 * 차량 상태 변경분 SSE 를 구독한다. `vehicles` 이벤트를 검증해 onChanges 로 넘기고, 언마운트하면 닫는다.
 * onChanges 가 바뀌면 다시 연결하므로 useCallback 으로 고정해서 넘긴다.
 */
export function useVehicleStatusStream(
  onChanges: (changes: VehicleStatus[]) => void,
): VehicleStatusStream {
  const [status, setStatus] = useState<SseConnectionStatus>('connecting');
  const [hasOpened, setHasOpened] = useState(false);
  const [lastReceivedAt, setLastReceivedAt] = useState<number | null>(null);
  const connectionRef = useRef<SseConnection | null>(null);

  useEffect(() => {
    const connection = sseClient.connect({
      path: STREAM_PATH,
      // 형식이 다르면 던진다. sseClient 가 연결은 유지하고 전역 오류로 알린다
      onMessage: (message) => {
        if (message.event !== VEHICLES_EVENT) {
          return;
        }
        onChanges(vehicleStatusChangesSchema.parse(JSON.parse(message.data)));
      },
      onReceive: () => {
        setLastReceivedAt(Date.now());
      },
      onStatusChange: (next) => {
        setStatus(next);
        if (next !== 'connecting') {
          setHasOpened(true);
        }
      },
    });
    connectionRef.current = connection;
    return () => {
      connection.close();
      connectionRef.current = null;
    };
  }, [onChanges]);

  const reconnect = useCallback(() => {
    connectionRef.current?.reconnect();
  }, []);

  return { status, hasOpened, lastReceivedAt, reconnect };
}
