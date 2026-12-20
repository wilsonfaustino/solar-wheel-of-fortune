import { domAnimation, LazyMotion } from 'motion/react';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/shallow';
import { CycleWidget, EventCountdownBadge, MemorialBanner } from './components/cycle';
import { NameManagementSidebar } from './components/sidebar';
import { CreateListDialog } from './components/sidebar/CreateListDialog';
import { Toaster } from './components/toast';
import { WheelHeader } from './components/WheelHeader';
import { RadialWheel, type RadialWheelRef } from './components/wheel';
import { THEMES } from './constants/themes';
import { useKeyboardShortcuts, useMediaQuery } from './hooks';
import { usePresentation } from './hooks/usePresentation';
import {
  isSampleList,
  selectActiveList,
  selectActiveNames,
  useNameStore,
} from './stores/useNameStore';
import { useSettingsStore } from './stores/useSettingsStore';
import type { Name } from './types/name';
import { scheduleAutoExclude } from './utils/autoExclude';
import { buildFaviconHref } from './utils/favicon';

const MobileSidebar = lazy(() =>
  import('./components/sidebar/MobileSidebar').then((module) => ({ default: module.MobileSidebar }))
);

function MobileOnboarding() {
  const sample = useNameStore((state) => isSampleList(selectActiveList(state)));
  const [creating, setCreating] = useState(false);
  if (!sample) return null;
  return (
    <>
      <button
        type="button"
        className="stage-tool font-mono border border-white/15 mb-3"
        onClick={() => setCreating(true)}
      >
        Create your own wheel
      </button>
      {creating && (
        <CreateListDialog
          defaultTitle=""
          onCreateList={useNameStore.getState().createList}
          onClose={() => setCreating(false)}
        />
      )}
    </>
  );
}

function App() {
  const wheelRef = useRef<RadialWheelRef>(null);
  const finishExclusion = useRef<(() => void) | undefined>(undefined);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showSchedule, setShowSchedule] = useState(false);
  const [manageRequest, setManageRequest] = useState(0);
  const sidebar = useRef<HTMLElement>(null);
  const { presenting, enter, exit } = usePresentation();
  const isLargeScreen = useMediaQuery('(min-width: 1024px)');
  const currentTheme = useSettingsStore((state) => state.currentTheme);
  const names = useNameStore(useShallow(selectActiveNames));
  const list = useNameStore(selectActiveList);
  const expandSchedule = !presenting || showSchedule;

  useEffect(() => {
    document.documentElement.dataset.theme = currentTheme;
    document
      .querySelector('link[rel="icon"]')
      ?.setAttribute('href', buildFaviconHref(THEMES[currentTheme].colors.accent));
  }, [currentTheme]);

  const handleSelect = useCallback((name: Name) => {
    const state = useNameStore.getState();
    state.selectName(name.id, 'wheel');
    finishExclusion.current = scheduleAutoExclude(name.id, () =>
      wheelRef.current?.clearSelection(name.id)
    );
  }, []);

  const getSpinNames = useCallback(() => {
    // A rapid second spin must use the post-exclusion roster.
    finishExclusion.current?.();
    return selectActiveNames(useNameStore.getState());
  }, []);

  function manageNames() {
    exit();
    if (isLargeScreen) setManageRequest((n) => n + 1);
    else setSidebarOpen(true);
  }
  useEffect(() => {
    if (manageRequest) sidebar.current?.querySelector('input')?.focus();
  }, [manageRequest]);

  const onSpinTrigger = useCallback(() => wheelRef.current?.spin(), []);
  useKeyboardShortcuts({ onSpinTrigger, onEscapePress: exit });

  const mobile = !isLargeScreen && !presenting;
  return (
    <LazyMotion features={domAnimation}>
      <div className="flex h-dvh w-full overflow-hidden bg-background text-text">
        {!presenting && isLargeScreen && (
          <aside ref={sidebar} className="shrink-0" aria-label="Manage wheel">
            <NameManagementSidebar key={manageRequest} />
          </aside>
        )}
        {mobile && (
          <Suspense fallback={null}>
            <MobileSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)}>
              <NameManagementSidebar isMobile />
            </MobileSidebar>
          </Suspense>
        )}
        <main className="flex min-w-0 flex-1 flex-col items-center overflow-y-auto scrollbar-themed">
          <Toaster />
          <WheelHeader
            mobile={!isLargeScreen}
            presenting={presenting}
            onManage={() => setSidebarOpen(true)}
            togglePresentation={presenting ? exit : enter}
            showSchedule={showSchedule}
            toggleSchedule={() => setShowSchedule((value) => !value)}
          />
          {expandSchedule && <CycleWidget />}
          <div className="wheel-stage">
            <RadialWheel
              key={list?.id}
              ref={wheelRef}
              names={names}
              roster={list?.names}
              latestPick={list?.history.at(-1)}
              getSpinNames={getSpinNames}
              onSelect={handleSelect}
              onManage={manageNames}
            />
          </div>
          {mobile && !sidebarOpen && <MobileOnboarding />}
          <div className="flex w-full shrink-0 flex-wrap items-center justify-center gap-3 px-3 pb-3 empty:hidden">
            {expandSchedule && <EventCountdownBadge />}
            {!presenting && <MemorialBanner />}
          </div>
        </main>
      </div>
    </LazyMotion>
  );
}
export default App;
