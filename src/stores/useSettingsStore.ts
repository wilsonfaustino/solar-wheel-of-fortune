import { create } from 'zustand';
import { createJSONStorage, type PersistStorage, persist } from 'zustand/middleware';
import { DEFAULT_THEME, THEMES } from '../constants/themes';
import type { Theme } from '../types/theme';

interface SettingsState {
  autoExcludeEnabled: boolean;
  clearSelectionAfterExclude: boolean;
  soundEnabled: boolean;
  memorialBannerEnabled: boolean;
  currentTheme: Theme;

  setAutoExclude: (enabled: boolean) => void;
  setClearSelectionAfterExclude: (enabled: boolean) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setMemorialBannerEnabled: (enabled: boolean) => void;
  setTheme: (theme: Theme) => void;
}

const SETTINGS_VERSION = 1;
const LEGACY_NAMES_STORE_KEY = 'radial-randomizer-v1-state';

/** Before version 1 the theme was saved in the names store. */
function readLegacyTheme(): Theme | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(LEGACY_NAMES_STORE_KEY) ?? 'null');
    const theme = saved?.state?.currentTheme;
    return Object.hasOwn(THEMES, theme) ? theme : undefined;
  } catch {
    return undefined;
  }
}

const jsonStorage = createJSONStorage<SettingsState>(
  () => localStorage
) as PersistStorage<SettingsState>;

// zustand runs migrate only for a saved value, so a missing key reads as version 0 to copy the legacy theme once.
const settingsStorage: PersistStorage<SettingsState> = {
  ...jsonStorage,
  getItem: (name) => jsonStorage.getItem(name) ?? { state: {} as SettingsState, version: 0 },
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      autoExcludeEnabled: true,
      clearSelectionAfterExclude: false,
      soundEnabled: false,
      memorialBannerEnabled: true,
      currentTheme: DEFAULT_THEME,

      setAutoExclude: (enabled) => set({ autoExcludeEnabled: enabled }),
      setClearSelectionAfterExclude: (enabled) => set({ clearSelectionAfterExclude: enabled }),
      setSoundEnabled: (enabled) => set({ soundEnabled: enabled }),
      setMemorialBannerEnabled: (enabled) => set({ memorialBannerEnabled: enabled }),
      setTheme: (theme) => set({ currentTheme: theme }),
    }),
    {
      name: 'settings-storage',
      version: SETTINGS_VERSION,
      storage: settingsStorage,
      migrate: (persisted, version) => {
        const state = persisted as SettingsState;
        if (version < 1) return { ...state, currentTheme: readLegacyTheme() ?? DEFAULT_THEME };
        return state;
      },
    }
  )
);
