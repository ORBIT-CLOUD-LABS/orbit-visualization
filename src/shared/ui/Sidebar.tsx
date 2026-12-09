import { useId, useState } from 'react';
import { Link, matchPath, useLocation } from 'react-router';

import { cn } from '@/shared/lib/cn';

import { FOCUS_RING } from './focusRingClassName';
import { KeyRoundIcon } from './icons/KeyRoundIcon';
import { PanelLeftCloseIcon } from './icons/PanelLeftCloseIcon';
import { PanelLeftOpenIcon } from './icons/PanelLeftOpenIcon';
import { OrbitLogo } from './OrbitLogo';

export type SidebarItem = {
  to: string;
  label: string;
  /** true 면 하위 경로에서는 선택되지 않는다. 예: "/" */
  end?: boolean;
  /** to 밖에서도 이 메뉴를 선택 상태로 둘 경로 패턴. 예: ["/vehicles/:vehicleId"] */
  activeFor?: readonly string[];
};

function isItemActive(item: SidebarItem, pathname: string): boolean {
  if (matchPath({ path: item.to, end: item.end ?? false }, pathname) !== null) {
    return true;
  }
  return item.activeFor?.some((pattern) => matchPath(pattern, pathname) !== null) ?? false;
}

type SidebarProps = {
  items: readonly SidebarItem[];
  /** 화면에 보여 줄 가린 토큰. 예: "Bearer ••••••••3f9a" */
  maskedToken: string;
  onChangeToken: () => void;
};

export function Sidebar({ items, maskedToken, onChangeToken }: SidebarProps) {
  // NavLink 는 to 아래 경로만 선택하므로 activeFor 까지 보려고 직접 맞춘다
  const { pathname } = useLocation();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const sidebarId = useId();

  return (
    <aside
      id={sidebarId}
      className={cn(
        'sticky top-0 flex h-screen shrink-0 flex-col gap-8 bg-surface py-6',
        isCollapsed ? 'w-18 px-3' : 'w-60 px-4',
      )}
    >
      <div className={cn('flex items-center', isCollapsed ? 'flex-col gap-4' : 'justify-between')}>
        <div className={cn('flex items-center gap-2.5', !isCollapsed && 'px-2')}>
          <OrbitLogo className="size-7" />
          {!isCollapsed && (
            <p className="flex flex-col">
              <span className="text-md font-bold text-fg">ORBIT</span>
              <span className="text-2xs text-fg-muted">OTA Campaign Console</span>
            </p>
          )}
        </div>
        <button
          type="button"
          aria-label="사이드바"
          aria-expanded={!isCollapsed}
          aria-controls={sidebarId}
          title={isCollapsed ? '사이드바 펼치기' : '사이드바 접기'}
          onClick={() => setIsCollapsed((collapsed) => !collapsed)}
          className={cn(
            'flex size-7 items-center justify-center rounded-sm text-nav-muted hover:bg-muted',
            FOCUS_RING,
          )}
        >
          {isCollapsed ? <PanelLeftOpenIcon /> : <PanelLeftCloseIcon />}
        </button>
      </div>

      <nav aria-label="주 메뉴">
        <ul className="flex flex-col gap-1">
          {items.map((item) => {
            const isActive = isItemActive(item, pathname);
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  aria-current={isActive ? 'page' : undefined}
                  // 접으면 글자가 숨으므로 마우스 사용자에게는 title 로 이름을 보여 준다
                  title={isCollapsed ? item.label : undefined}
                  className={cn(
                    'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-base',
                    FOCUS_RING,
                    isCollapsed && 'justify-center',
                    isActive
                      ? 'bg-primary-soft font-bold text-primary'
                      : 'font-medium text-nav hover:bg-muted',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'size-4 shrink-0 rounded-xs',
                      isActive ? 'bg-primary' : 'bg-nav-muted',
                    )}
                  />
                  <span className={cn(isCollapsed && 'sr-only')}>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {isCollapsed ? (
        <button
          type="button"
          aria-label="토큰 변경"
          title="토큰 변경"
          onClick={onChangeToken}
          className={cn(
            'mt-auto flex items-center justify-center rounded-xl bg-subtle p-3 text-nav-muted hover:bg-muted',
            FOCUS_RING,
          )}
        >
          <KeyRoundIcon />
        </button>
      ) : (
        <div className="mt-auto flex flex-col items-start gap-2 rounded-xl bg-subtle p-3">
          <p className="text-2xs text-fg-muted">관리자 토큰</p>
          <p className="font-mono text-2xs break-all text-fg">{maskedToken}</p>
          <button
            type="button"
            onClick={onChangeToken}
            className={cn(
              'rounded-xs text-xs font-medium text-primary hover:underline',
              FOCUS_RING,
            )}
          >
            토큰 변경
          </button>
        </div>
      )}
    </aside>
  );
}
