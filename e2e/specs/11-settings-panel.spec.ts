import { AUTO_EXCLUDE_DELAY_MS } from '../../src/utils/autoExclude';
import { expect, test } from '../fixtures/localStorage.fixture';
import { NAME_STORE_KEY } from '../utils/storage';

test.describe('SettingsPanel', () => {
  test.use({ fakeClock: true });

  test('should disable auto-exclusion when toggled OFF', async ({
    settingsPage,
    wheelPage,
    page,
  }) => {
    // Switch to Settings tab
    await settingsPage.openTab('settings');

    // Verify auto-exclude is ON by default
    await expect(settingsPage.autoExcludeSwitch).toBeChecked();

    // Verify initial localStorage state
    const initialStorage = await settingsPage.getSettingsFromStorage();
    expect(initialStorage.autoExcludeEnabled).toBe(true);

    // Toggle auto-exclude OFF
    await settingsPage.toggleAutoExclude();

    // Verify toggle state changed
    await expect(settingsPage.autoExcludeSwitch).not.toBeChecked();

    // Verify localStorage updated
    const updatedStorage = await settingsPage.getSettingsFromStorage();
    expect(updatedStorage.autoExcludeEnabled).toBe(false);

    // Get initial wheel count
    await expect(wheelPage.labelTexts).toHaveCount(12);

    // Spin wheel
    await wheelPage.spin();

    await page.clock.runFor(AUTO_EXCLUDE_DELAY_MS);

    // The store persists on every change, so storage shows an exclusion before the wheel redraws
    const excludedCount = await page.evaluate((storeKey) => {
      const { lists, activeListId } = JSON.parse(localStorage.getItem(storeKey) ?? '{}').state;
      const activeList = lists.find((list: { id: string }) => list.id === activeListId);
      return activeList.names.filter((name: { isExcluded: boolean }) => name.isExcluded).length;
    }, NAME_STORE_KEY);
    expect(excludedCount).toBe(0);
    await expect(wheelPage.labelTexts).toHaveCount(12);
  });

  test('should clear selection after exclusion when enabled', async ({
    settingsPage,
    wheelPage,
    page,
  }) => {
    // Switch to Settings tab
    await settingsPage.openTab('settings');

    // Auto-exclude should be ON by default, enable clear-selection
    await settingsPage.toggleClearSelection();

    // Verify clear-selection enabled
    await expect(settingsPage.clearSelectionSwitch).toBeChecked();

    // Verify localStorage updated
    const settings = await settingsPage.getSettingsFromStorage();
    expect(settings.clearSelectionAfterExclude).toBe(true);

    await wheelPage.spin();
    await expect(wheelPage.selectedLabel).toHaveCount(1);

    // Auto-exclusion clears the selection in the same step
    await page.clock.runFor(AUTO_EXCLUDE_DELAY_MS);
    await expect(wheelPage.labelTexts).toHaveCount(11);
    await expect(wheelPage.selectedLabel).toHaveCount(0);
  });

  test('should persist settings across reloads', async ({ settingsPage, page }) => {
    // Switch to Settings tab
    await settingsPage.openTab('settings');

    // Toggle auto-exclude OFF
    await settingsPage.toggleAutoExclude();

    // Verify toggle state
    await expect(settingsPage.autoExcludeSwitch).not.toBeChecked();

    // Verify localStorage
    const storageBeforeReload = await settingsPage.getSettingsFromStorage();
    expect(storageBeforeReload.autoExcludeEnabled).toBe(false);

    // Reload page
    await page.reload();

    // Switch to Settings tab again
    await settingsPage.openTab('settings');

    // Verify auto-exclude still OFF (UI)
    await expect(settingsPage.autoExcludeSwitch).not.toBeChecked();

    // Verify localStorage persisted
    const storageAfterReload = await settingsPage.getSettingsFromStorage();
    expect(storageAfterReload.autoExcludeEnabled).toBe(false);
  });

  test('should persist the spin sound toggle across reloads', async ({ settingsPage, page }) => {
    await settingsPage.openTab('settings');

    await expect(settingsPage.soundSwitch).not.toBeChecked();

    await settingsPage.toggleSound();
    await expect(settingsPage.soundSwitch).toBeChecked();
    expect((await settingsPage.getSettingsFromStorage()).soundEnabled).toBe(true);

    await page.reload();
    await settingsPage.openTab('settings');

    await expect(settingsPage.soundSwitch).toBeChecked();
  });
});
