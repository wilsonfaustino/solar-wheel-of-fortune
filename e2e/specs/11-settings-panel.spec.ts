import { expect, test } from '../fixtures/localStorage.fixture';

test.describe('SettingsPanel', () => {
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

    // Wait 2.5 seconds (auto-exclusion timer would fire at 2s)
    await page.waitForTimeout(2500);

    // Verify name NOT excluded (count still 12)
    await expect(wheelPage.labelTexts).toHaveCount(12);
  });

  test('should clear selection after exclusion when enabled', async ({
    settingsPage,
    wheelPage,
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

    // Auto-exclusion fires after 2 seconds and clears the selection in the same step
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

  test('should show/hide clear-selection toggle based on auto-exclude', async ({
    settingsPage,
  }) => {
    // Switch to Settings tab
    await settingsPage.openTab('settings');

    // Auto-exclude ON by default, clear-selection should be visible
    await expect(settingsPage.clearSelectionSwitch).toBeVisible();

    // Toggle auto-exclude OFF
    await settingsPage.toggleAutoExclude();

    // Clear-selection toggle should be hidden
    await expect(settingsPage.clearSelectionSwitch).toBeHidden();

    // Toggle auto-exclude back ON
    await settingsPage.toggleAutoExclude();

    // Clear-selection toggle should be visible again
    await expect(settingsPage.clearSelectionSwitch).toBeVisible();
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
