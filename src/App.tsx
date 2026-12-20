import { domAnimation, LazyMotion } from 'motion/react';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/shallow';
import { CycleWidget, EventCountdownBadge, MemorialBanner } from './components/cycle';
import { MobileHeader } from './components/MobileHeader';
import { NameManagementSidebar } from './components/sidebar';
import { CreateListDialog } from './components/sidebar/CreateListDialog';
import { Toaster } from './components/toast';
import { GlitchText } from './components/ui/GlitchText';
import { RadialWheel, type RadialWheelRef } from './components/wheel';
import { THEMES } from './constants/themes';
import { useKeyboardShortcuts, useMediaQuery } from './hooks';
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

const instructionText = 'CLICK CENTER TO RANDOMIZE';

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
  const [manageRequest, setManageRequest] = useState(0);
  const sidebar = useRef<HTMLElement>(null);
  const list = useNameStore(selectActiveList);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isLargeScreen = useMediaQuery('(min-width: 1024px)');
  const currentTheme = useSettingsStore((state) => state.currentTheme);
  const names = useNameStore(useShallow(selectActiveNames));
  const isMatrixTheme = currentTheme === 'matrix';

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
    if (isLargeScreen) setManageRequest((n) => n + 1);
    else setSidebarOpen(true);
  }
  useEffect(() => {
    if (manageRequest) sidebar.current?.querySelector('input')?.focus();
  }, [manageRequest]);

  const handleToggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => !prev);
  }, []);

  const handleCloseSidebar = useCallback(() => {
    setSidebarOpen(false);
  }, []);

  const onSpinTrigger = useCallback(() => wheelRef.current?.spin(), []);
  useKeyboardShortcuts({ onSpinTrigger });

  return (
    <LazyMotion features={domAnimation}>
      <div className="flex flex-col h-screen w-screen bg-background">
        {/* Mobile Header */}
        {!isLargeScreen && (
          <header className="flex w-full shrink-0 items-center gap-2 px-3 py-2 font-mono sm:gap-4 sm:px-6">
            <MobileHeader onToggleSidebar={handleToggleSidebar} />
          </header>
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex overflow-hidden">
          {/* Desktop Sidebar */}
          {isLargeScreen && (
            <aside ref={sidebar} className="shrink-0" aria-label="Manage wheel">
              <NameManagementSidebar key={manageRequest} />
            </aside>
          )}

          {/* Mobile/Tablet Sidebar Drawer */}
          {!isLargeScreen && (
            <Suspense fallback={null}>
              <MobileSidebar isOpen={sidebarOpen} onClose={handleCloseSidebar}>
                <NameManagementSidebar isMobile />
              </MobileSidebar>
            </Suspense>
          )}

          {/* Main Wheel Area */}
          <div className="flex-1 flex flex-col items-center justify-center gap-4 p-4 sm:p-6 lg:p-8 relative">
            <Toaster />
            <CycleWidget />
            <div className="wheel-stage relative">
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
              <div className="absolute top-2 sm:top-4 lg:top-8 left-1/2 -translate-x-1/2 text-xs tracking-wider font-mono text-text/40">
                {isMatrixTheme ? <GlitchText>{instructionText}</GlitchText> : instructionText}
              </div>
            </div>
            {!isLargeScreen && !sidebarOpen && <MobileOnboarding />}
            <div className="pointer-events-none absolute bottom-16 right-4 z-10 flex flex-col items-end gap-3 lg:bottom-20 lg:right-8">
              <MemorialBanner />
              <EventCountdownBadge />
            </div>
          </div>
        </div>
      </div>
    </LazyMotion>
  );
}

export default App;
