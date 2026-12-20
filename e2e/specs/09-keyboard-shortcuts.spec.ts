import { expect, test } from '../fixtures/localStorage.fixture';

test.describe('Keyboard Shortcuts', () => {
  test('should not spin when typing in input field', async ({ page, sidebarPage, wheelPage }) => {
    // Focus on Add Name input
    await sidebarPage.addNameInput.focus();

    // Type key by key so the Space keydown reaches the shortcut handler
    await sidebarPage.addNameInput.pressSequentially('John Doe');

    // Wait a bit to ensure no spin triggered
    await page.waitForTimeout(1000);

    // Verify input still contains "John Doe" (space was not interpreted as spin command)
    await expect(sidebarPage.addNameInput).toHaveValue('John Doe');

    // Verify no result appeared (which would indicate a spin)
    await expect(wheelPage.result).toHaveCount(0);
  });

  test('Space changes the focused switch without recording a draw', async ({
    settingsPage,
    sidebarPage,
    historyPage,
  }) => {
    await sidebarPage.openTab('settings');
    await settingsPage.soundSwitch.press('Space');
    await expect(settingsPage.soundSwitch).toBeChecked();
    await sidebarPage.openTab('history');
    await expect(historyPage.noHistoryMessage).toBeVisible();
  });
});
