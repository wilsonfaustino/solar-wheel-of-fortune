import { selectActiveNames, useNameStore } from '../stores/useNameStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { isUnavailableToday } from './name';

// Gives the selection toast time to show before the name leaves the wheel
export const AUTO_EXCLUDE_DELAY_MS = 2000;

export function scheduleAutoExclude(nameId: string, clearSelection: () => void) {
  const { autoExcludeEnabled, clearSelectionAfterExclude } = useSettingsStore.getState();
  if (!autoExcludeEnabled) return;

  // Recheck eligibility after the delay so auto-exclusion keeps a selectable name.
  setTimeout(() => {
    const state = useNameStore.getState();
    const selectable = selectActiveNames(state).filter((entry) => !isUnavailableToday(entry));
    if (selectable.length <= 1) return;
    state.toggleNameExclusion(nameId);
    if (clearSelectionAfterExclude) clearSelection();
  }, AUTO_EXCLUDE_DELAY_MS);
}
