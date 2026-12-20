import { selectActiveNames, useNameStore } from '../stores/useNameStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { isUnavailableToday } from './name';

// Keep the winner on the ring briefly, or until the next spin begins.
export const AUTO_EXCLUDE_DELAY_MS = 2000;

export function scheduleAutoExclude(nameId: string, clearSelection: () => void) {
  const { autoExcludeEnabled, clearSelectionAfterExclude } = useSettingsStore.getState();
  if (!autoExcludeEnabled) return;
  const initial = useNameStore.getState();
  const selectedAt = selectActiveNames(initial).find((name) => name.id === nameId)?.lastSelectedAt;

  function finish() {
    if (timer === undefined) return;
    clearTimeout(timer);
    timer = undefined;
    const state = useNameStore.getState();
    if (state.activeListId !== initial.activeListId) return;
    const activeNames = selectActiveNames(state);
    const picked = activeNames.find((name) => name.id === nameId);
    // A reset, manual exclusion, or a newer selection supersedes the timer.
    if (!picked || picked.lastSelectedAt !== selectedAt) return;
    if (!activeNames.some((name) => name.id !== nameId && !isUnavailableToday(name))) return;
    state.toggleNameExclusion(nameId);
    if (clearSelectionAfterExclude) clearSelection();
  }
  let timer: ReturnType<typeof setTimeout> | undefined = setTimeout(finish, AUTO_EXCLUDE_DELAY_MS);
  return finish;
}
