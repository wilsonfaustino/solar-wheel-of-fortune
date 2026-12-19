import { beforeEach, describe, expect, test } from 'vitest';
import { useSettingsStore } from './useSettingsStore';

describe('useSettingsStore', () => {
  beforeEach(() => {
    // Reset store to default state before each test
    const state = useSettingsStore.getState();
    state.autoExcludeEnabled = true;
    state.clearSelectionAfterExclude = false;
    state.soundEnabled = false;
    state.memorialBannerEnabled = true;
  });

  describe('initial state', () => {
    test('should have autoExcludeEnabled set to true by default', () => {
      const state = useSettingsStore.getState();
      expect(state.autoExcludeEnabled).toBe(true);
    });

    test('should have clearSelectionAfterExclude set to false by default', () => {
      const state = useSettingsStore.getState();
      expect(state.clearSelectionAfterExclude).toBe(false);
    });

    test('should have soundEnabled set to false by default', () => {
      const state = useSettingsStore.getState();
      expect(state.soundEnabled).toBe(false);
    });

    test('should have memorialBannerEnabled set to true by default', () => {
      const state = useSettingsStore.getState();
      expect(state.memorialBannerEnabled).toBe(true);
    });
  });

  describe('setAutoExclude', () => {
    test('should disable auto-exclude when set to false', () => {
      const { setAutoExclude } = useSettingsStore.getState();

      setAutoExclude(false);

      const state = useSettingsStore.getState();
      expect(state.autoExcludeEnabled).toBe(false);
    });

    test('should enable auto-exclude when set to true', () => {
      const { setAutoExclude } = useSettingsStore.getState();

      setAutoExclude(false);
      setAutoExclude(true);

      const state = useSettingsStore.getState();
      expect(state.autoExcludeEnabled).toBe(true);
    });
  });

  describe('setClearSelectionAfterExclude', () => {
    test('should enable clear selection when set to true', () => {
      const { setClearSelectionAfterExclude } = useSettingsStore.getState();

      setClearSelectionAfterExclude(true);

      const state = useSettingsStore.getState();
      expect(state.clearSelectionAfterExclude).toBe(true);
    });

    test('should disable clear selection when set to false', () => {
      const { setClearSelectionAfterExclude } = useSettingsStore.getState();

      setClearSelectionAfterExclude(true);
      setClearSelectionAfterExclude(false);

      const state = useSettingsStore.getState();
      expect(state.clearSelectionAfterExclude).toBe(false);
    });
  });

  describe('setSoundEnabled', () => {
    test('should enable sound when set to true', () => {
      const { setSoundEnabled } = useSettingsStore.getState();

      setSoundEnabled(true);

      const state = useSettingsStore.getState();
      expect(state.soundEnabled).toBe(true);
    });

    test('should disable sound when set to false', () => {
      const { setSoundEnabled } = useSettingsStore.getState();

      setSoundEnabled(true);
      setSoundEnabled(false);

      const state = useSettingsStore.getState();
      expect(state.soundEnabled).toBe(false);
    });

    test('changing sound should not affect autoExclude', () => {
      const { setSoundEnabled } = useSettingsStore.getState();

      setSoundEnabled(true);

      const state = useSettingsStore.getState();
      expect(state.autoExcludeEnabled).toBe(true);
    });
  });

  describe('setMemorialBannerEnabled', () => {
    test('should hide the memorial banner when set to false', () => {
      const { setMemorialBannerEnabled } = useSettingsStore.getState();

      setMemorialBannerEnabled(false);

      expect(useSettingsStore.getState().memorialBannerEnabled).toBe(false);
    });

    test('should show the memorial banner again when set to true', () => {
      const { setMemorialBannerEnabled } = useSettingsStore.getState();

      setMemorialBannerEnabled(false);
      setMemorialBannerEnabled(true);

      expect(useSettingsStore.getState().memorialBannerEnabled).toBe(true);
    });
  });

  describe('setTheme', () => {
    test('should switch between all 3 themes', () => {
      const { setTheme } = useSettingsStore.getState();

      for (const theme of ['cyan', 'matrix', 'sunset'] as const) {
        setTheme(theme);
        expect(useSettingsStore.getState().currentTheme).toBe(theme);
      }
    });
  });

  describe('settings independence', () => {
    test('changing autoExclude should not affect clearSelection', () => {
      const { setAutoExclude, setClearSelectionAfterExclude } = useSettingsStore.getState();

      setClearSelectionAfterExclude(true);
      setAutoExclude(false);

      const state = useSettingsStore.getState();
      expect(state.autoExcludeEnabled).toBe(false);
      expect(state.clearSelectionAfterExclude).toBe(true);
    });

    test('changing clearSelection should not affect autoExclude', () => {
      const { setAutoExclude, setClearSelectionAfterExclude } = useSettingsStore.getState();

      setAutoExclude(false);
      setClearSelectionAfterExclude(true);

      const state = useSettingsStore.getState();
      expect(state.autoExcludeEnabled).toBe(false);
      expect(state.clearSelectionAfterExclude).toBe(true);
    });
  });
});
