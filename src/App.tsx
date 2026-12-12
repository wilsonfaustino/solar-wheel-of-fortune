import { domAnimation, LazyMotion } from 'motion/react';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/shallow';
import { CycleWidget, EventCountdownBadge, MemorialBanner } from './components/cycle';
import { Footer } from './components/Footer';
import { MobileHeader } from './components/MobileHeader';
import { NameManagementSidebar } from './components/sidebar';
import { showSelectionToast, Toaster } from './components/toast';
import { GlitchText } from './components/ui/GlitchText';
import { RadialWheel, type RadialWheelRef } from './components/wheel';
import { THEMES } from './constants/themes';
import { useKeyboardShortcuts, useMediaQuery } from './hooks';
import { selectActiveNames, useNameStore } from './stores/useNameStore';
import { useSettingsStore } from './stores/useSettingsStore';
import type { Name } from './types/name';
import { buildFaviconHref } from './utils/favicon';
import { isUnavailableToday } from './utils/name';

const instructionText = 'CLICK CENTER TO RANDOMIZE';

const MobileSidebar = lazy(() =>
  import('./components/sidebar/MobileSidebar').then((module) => ({ default: module.MobileSidebar }))
);

function App() {
  const wheelRef = useRef<RadialWheelRef>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isLargeScreen = useMediaQuery('(min-width: 1024px)');
  const currentTheme = useNameStore((state) => state.currentTheme);
  const names = useNameStore(useShallow(selectActiveNames));
  const isMatrixTheme = currentTheme === 'matrix';

  useEffect(() => {
    document.documentElement.dataset.theme = currentTheme;
    document
      .querySelector('link[rel="icon"]')
      ?.setAttribute('href', buildFaviconHref(THEMES[currentTheme].colors.accent));
  }, [currentTheme]);

  const handleSelect = useCallback((name: Name) => {
    useNameStore.getState().selectName(name.id, 'wheel');
    showSelectionToast(name);
    const { autoExcludeEnabled, clearSelectionAfterExclude } = useSettingsStore.getState();
    if (!autoExcludeEnabled) return;

    // Recheck eligibility after the delay so auto-exclusion keeps a selectable name.
    setTimeout(() => {
      const state = useNameStore.getState();
      const selectable = selectActiveNames(state).filter((entry) => !isUnavailableToday(entry));
      if (selectable.length <= 1) return;
      state.toggleNameExclusion(name.id);
      if (clearSelectionAfterExclude) wheelRef.current?.clearSelection();
    }, 2000);
  }, []);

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
        {!isLargeScreen && <MobileHeader onToggleSidebar={handleToggleSidebar} />}

        {/* Main Content Area */}
        <div className="flex-1 flex overflow-hidden">
          {/* Desktop Sidebar */}
          {isLargeScreen && <NameManagementSidebar />}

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
            <div className="relative w-full sm:max-w-2xl lg:max-w-4xl h-full flex items-center justify-center">
              <RadialWheel ref={wheelRef} names={names} onSelect={handleSelect} />

              <div className="absolute top-2 sm:top-4 lg:top-8 left-1/2 -translate-x-1/2 text-xs tracking-wider font-mono text-text/40">
                {isMatrixTheme ? <GlitchText>{instructionText}</GlitchText> : instructionText}
              </div>
            </div>
            <div className="pointer-events-none absolute bottom-16 right-4 z-10 flex flex-col items-end gap-3 lg:bottom-20 lg:right-8">
              <MemorialBanner />
              <EventCountdownBadge />
            </div>
            <Footer />
          </div>
        </div>
      </div>
    </LazyMotion>
  );
}

export default App;
