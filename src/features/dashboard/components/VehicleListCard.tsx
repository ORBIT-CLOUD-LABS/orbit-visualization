import { useId, useMemo, useState } from 'react';

import type { EdgeColor } from '@/shared/cdnEdge/edgeColor';
import { formatPageSummary } from '@/shared/lib/formatPageSummary';
import type { QueryState } from '@/shared/lib/toQueryState';
import { usePagination } from '@/shared/lib/usePagination';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { EmptyState } from '@/shared/ui/EmptyState';
import { LoadErrorAlert } from '@/shared/ui/LoadErrorAlert';
import { LoadingRows } from '@/shared/ui/LoadingRows';
import { Pagination } from '@/shared/ui/Pagination';

import type { VehicleStatus } from '../api/vehicleStatusSchema';
import {
  collectFilterOptions,
  EMPTY_VEHICLE_FILTER,
  filterVehicles,
  type VehicleFilter,
} from '../lib/filterVehicles';

import { VehicleFilters } from './VehicleFilters';
import { VehicleTable } from './VehicleTable';

const SKELETON_ROW_COUNT = 5;
const NO_VEHICLES: readonly VehicleStatus[] = [];

type VehicleListCardProps = {
  state: QueryState<readonly VehicleStatus[]>;
  /** 배정 Edge 칸에 붙일 Edge 구분색. Edge 를 받지 못했으면 빈 Map 이라 id 만 보여 준다 */
  edgeColors: ReadonlyMap<string, EdgeColor>;
};

export function VehicleListCard({ state, edgeColors }: VehicleListCardProps) {
  const headingId = useId();
  const [filter, setFilter] = useState<VehicleFilter>(EMPTY_VEHICLE_FILTER);
  const vehicles = state.status === 'success' ? state.data : NO_VEHICLES;

  const options = useMemo(() => collectFilterOptions(vehicles), [vehicles]);
  const filtered = useMemo(() => filterVehicles(vehicles, filter), [vehicles, filter]);
  // 필터를 바꿀 때마다 새 객체로 바꾸므로 filter 하나로 1페이지 복귀를 판단한다
  const pagination = usePagination(filtered, { resetDeps: [filter] });

  function renderBody() {
    if (state.status === 'pending') {
      return (
        <LoadingRows
          label="차량 목록을 불러오는 중입니다"
          rows={SKELETON_ROW_COUNT}
          variant="divided"
        />
      );
    }
    if (state.status === 'error') {
      return (
        <LoadErrorAlert
          message="차량 목록을 불러오지 못했습니다"
          errorCode={state.errorCode}
          onRetry={state.onRetry}
        />
      );
    }
    if (vehicles.length === 0) {
      return (
        <EmptyState
          title="아직 체크인한 차량이 없습니다"
          description="차량이 처음 체크인하면 여기에 표시됩니다"
        />
      );
    }
    if (filtered.length === 0) {
      return (
        <EmptyState
          title="조건에 맞는 차량이 없습니다"
          description="필터를 바꾸거나 초기화해 보세요"
          action={
            <Button variant="secondary" onClick={() => setFilter(EMPTY_VEHICLE_FILTER)}>
              필터 초기화
            </Button>
          }
        />
      );
    }
    return (
      <>
        <VehicleTable
          vehicles={pagination.pageItems}
          edgeColors={edgeColors}
          labelledBy={headingId}
        />
        <Pagination
          page={pagination.page}
          pageCount={pagination.pageCount}
          onPageChange={pagination.setPage}
          summary={formatPageSummary(pagination, '대')}
        />
      </>
    );
  }

  return (
    <Card
      title="차량 목록"
      titleId={headingId}
      action={
        vehicles.length > 0 ? (
          <VehicleFilters
            filter={filter}
            models={options.models}
            edgeIds={options.edgeIds}
            onChange={setFilter}
          />
        ) : undefined
      }
    >
      {renderBody()}
    </Card>
  );
}
