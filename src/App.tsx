import { domAnimation, LazyMotion } from 'motion/react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  import('./components/sidebar').then((module) => ({ default: module.MobileSidebar }))
);

function App() {
  const wheelRef = useRef<RadialWheelRef>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { isSmallScreen, isMediumScreen, isLargeScreen } = useMediaQuery();

  const { lists, activeListId, currentTheme } = useNameStore(
    useShallow((state) => ({
      lists: state.lists,
      activeListId: state.activeListId,
      currentTheme: state.currentTheme,
    }))
  );
  const selectName = useNameStore((state) => state.selectName);
  const toggleNameExclusion = useNameStore((state) => state.toggleNameExclusion);

  const isMatrixTheme = currentTheme === 'matrix';

  const { autoExcludeEnabled, clearSelectionAfterExclude } = useSettingsStore(
    useShallow((state) => ({
      autoExcludeEnabled: state.autoExcludeEnabled,
      clearSelectionAfterExclude: state.clearSelectionAfterExclude,
    }))
  );

  useEffect(() => {
    document.documentElement.dataset.theme = currentTheme;
    document
      .querySelector('link[rel="icon"]')
      ?.setAttribute('href', buildFaviconHref(THEMES[currentTheme].colors.accent));
  }, [currentTheme]);

  const names = useMemo(() => selectActiveNames({ lists, activeListId }), [lists, activeListId]);

  const handleSelect = useCallback(
    (name: Name) => {
      selectName(name.id, 'wheel');
      showSelectionToast(name);

      // Auto-exclude after 2 seconds (only if setting is enabled and not the last name)
      if (autoExcludeEnabled) {
        setTimeout(() => {
          const selectableNames = selectActiveNames(useNameStore.getState()).filter(
            (activeName) => !isUnavailableToday(activeName)
          );

          // Only auto-exclude if more than 1 selectable name remains
          if (selectableNames.length > 1) {
            toggleNameExclusion(name.id);

            // Clear selection if setting is enabled
            if (clearSelectionAfterExclude) {
              wheelRef.current?.clearSelection();
            }
          }
        }, 2000);
      }
    },
    [selectName, toggleNameExclusion, autoExcludeEnabled, clearSelectionAfterExclude]
  );

  const handleToggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => !prev);
  }, []);

  const handleCloseSidebar = useCallback(() => {
    setSidebarOpen(false);
  }, []);

  useKeyboardShortcuts({
    onSpinTrigger: () => wheelRef.current?.spin(),
  });

  return (
    <LazyMotion features={domAnimation}>
      <div className="flex flex-col h-screen w-screen bg-background">
        {/* Mobile Header */}
        {(isSmallScreen || isMediumScreen) && (
          <MobileHeader onToggleSidebar={handleToggleSidebar} />
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex overflow-hidden">
          {/* Desktop Sidebar */}
          {isLargeScreen && <NameManagementSidebar />}

          {/* Mobile/Tablet Sidebar Drawer */}
          {(isSmallScreen || isMediumScreen) && (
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
