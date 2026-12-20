import { beforeEach, describe, expect, test, vi } from 'vitest';

const NAMES_KEY = 'radial-randomizer-v1-state';
const SETTINGS_KEY = 'settings-storage';

function seed(key: string, state: Record<string, unknown>, version: number) {
  localStorage.setItem(key, JSON.stringify({ state, version }));
}

function readSaved(key: string) {
  return JSON.parse(localStorage.getItem(key) ?? 'null');
}

async function loadSettingsStore() {
  const { useSettingsStore } = await import('./useSettingsStore');
  return useSettingsStore;
}

describe('theme moves from the names store to the settings store', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  test('copies the old theme when no settings are saved', async () => {
    seed(NAMES_KEY, { lists: [], activeListId: null, currentTheme: 'matrix' }, 1);

    const useSettingsStore = await loadSettingsStore();

    expect(useSettingsStore.getState().currentTheme).toBe('matrix');
    expect(readSaved(SETTINGS_KEY).state.currentTheme).toBe('matrix');
  });

  test('copies the old theme into saved settings that have no theme', async () => {
    seed(NAMES_KEY, { lists: [], activeListId: null, currentTheme: 'sunset' }, 1);
    seed(SETTINGS_KEY, { soundEnabled: true, autoExcludeEnabled: false }, 0);

    const useSettingsStore = await loadSettingsStore();

    const state = useSettingsStore.getState();
    expect(state.currentTheme).toBe('sunset');
    expect(state.soundEnabled).toBe(true);
    expect(state.autoExcludeEnabled).toBe(false);
    expect(readSaved(SETTINGS_KEY).state.currentTheme).toBe('sunset');
  });

  test('keeps the old theme when the names store loads first and rewrites its key', async () => {
    seed(NAMES_KEY, { lists: [], activeListId: null, history: [], currentTheme: 'matrix' }, 0);

    await import('./useNameStore');
    const useSettingsStore = await loadSettingsStore();

    expect(useSettingsStore.getState().currentTheme).toBe('matrix');
    expect(readSaved(SETTINGS_KEY).state.currentTheme).toBe('matrix');
    expect(readSaved(NAMES_KEY).state).not.toHaveProperty('currentTheme');
  });

  test('keeps a saved settings theme over the old names store theme', async () => {
    seed(NAMES_KEY, { lists: [], activeListId: null, currentTheme: 'matrix' }, 1);
    seed(SETTINGS_KEY, { currentTheme: 'sunset' }, 1);

    const useSettingsStore = await loadSettingsStore();

    expect(useSettingsStore.getState().currentTheme).toBe('sunset');
  });

  test('uses the default theme when nothing is saved', async () => {
    const useSettingsStore = await loadSettingsStore();

    expect(useSettingsStore.getState().currentTheme).toBe('cyan');
  });

  test('ignores an old theme value that is not a known theme', async () => {
    seed(NAMES_KEY, { lists: [], activeListId: null, currentTheme: 'neon' }, 1);

    const useSettingsStore = await loadSettingsStore();

    expect(useSettingsStore.getState().currentTheme).toBe('cyan');
  });

  test('keeps working in memory when the browser blocks localStorage', async () => {
    const blockedStorage = vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });

    try {
      const useSettingsStore = await loadSettingsStore();
      useSettingsStore.getState().setTheme('matrix');

      expect(useSettingsStore.getState().currentTheme).toBe('matrix');
    } finally {
      blockedStorage.mockRestore();
    }
  });

  test('saves a theme change in the settings store', async () => {
    const useSettingsStore = await loadSettingsStore();

    useSettingsStore.getState().setTheme('sunset');

    expect(readSaved(SETTINGS_KEY).state.currentTheme).toBe('sunset');
  });
});
