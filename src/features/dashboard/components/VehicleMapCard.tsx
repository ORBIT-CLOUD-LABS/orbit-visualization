import { useId, useMemo, useState } from 'react';

import type { CdnEdgeStatus } from '@/shared/cdnEdge/cdnEdgeSchema';
import { cn } from '@/shared/lib/cn';
import type { QueryState } from '@/shared/lib/toQueryState';
import { MapSkeleton } from '@/shared/map/MapSkeleton';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { LoadErrorAlert } from '@/shared/ui/LoadErrorAlert';

import type { VehicleStatus } from '../api/vehicleStatusSchema';
import {
  toVehicleMarkers,
  type VehicleMarker,
  type VehicleMarkerCache,
} from '../lib/toVehicleMarkers';

import { VehicleMap } from './VehicleMap';

const NO_MARKERS: readonly VehicleMarker[] = [];
const NO_EDGES: readonly CdnEdgeStatus[] = [];

type VehicleMapCardProps = {
  vehicleState: QueryState<readonly VehicleStatus[]>;
  /** Edge 상태. 받지 못했으면 차량만 그린다 */
  edgeState: QueryState<readonly CdnEdgeStatus[]>;
  /** 넓게 펼쳤으면 true. 카드 폭은 배치하는 쪽이 정하고, 카드는 지도 높이만 늘린다 */
  isExpanded: boolean;
  onToggleExpanded: () => void;
};

/** 차량 위치와 배정 Edge 지도 카드 */
export function VehicleMapCard({
  vehicleState,
  edgeState,
  isExpanded,
  onToggleExpanded,
}: VehicleMapCardProps) {
  const mapAreaId = useId();
  const [markerCache] = useState<VehicleMarkerCache>(() => new WeakMap());
  const vehicles = vehicleState.status === 'success' ? vehicleState.data : undefined;
  const markers = useMemo(
    () => (vehicles === undefined ? NO_MARKERS : toVehicleMarkers(vehicles, markerCache)),
    [vehicles, markerCache],
  );
  const unlocatedCount = vehicles === undefined ? 0 : vehicles.length - markers.length;

  function renderBody() {
    if (vehicleState.status === 'pending') {
      return <MapSkeleton label="차량 위치를 불러오는 중입니다" />;
    }
    if (vehicleState.status === 'error') {
      return (
        <LoadErrorAlert
          message="차량 위치를 불러오지 못했습니다"
          errorCode={vehicleState.errorCode}
          onRetry={vehicleState.onRetry}
        />
      );
    }
    return (
      <VehicleMap
        markers={markers}
        edges={edgeState.status === 'success' ? edgeState.data : NO_EDGES}
        // Edge 를 받았거나 끝내 받지 못했으면 처음 한 번 범위를 맞춘다
        isReadyToFit={edgeState.status !== 'pending'}
      />
    );
  }

  return (
    <Card
      title="차량 위치 · 배정 Edge"
      description={
        unlocatedCount > 0
          ? `위치 정보가 없는 차량 ${unlocatedCount}대는 지도에 표시되지 않습니다`
          : undefined
      }
      action={
        <Button
          variant="ghost"
          aria-expanded={isExpanded}
          aria-controls={mapAreaId}
          onClick={onToggleExpanded}
        >
          {isExpanded ? '작게 보기' : '크게 보기'}
        </Button>
      }
      className="min-w-0 flex-1 gap-3"
    >
      <div
        id={mapAreaId}
        // 오류 안내만 있을 때는 빈 자리가 남지 않도록 높이를 늘리지 않는다
        className={cn(
          'flex flex-col',
          isExpanded && vehicleState.status !== 'error' ? 'h-140' : 'flex-1',
        )}
      >
        {renderBody()}
      </div>
    </Card>
  );
}
