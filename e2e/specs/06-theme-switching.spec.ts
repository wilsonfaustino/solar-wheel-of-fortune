import { expect, test } from '../fixtures/localStorage.fixture';

test.describe('Theme Switching', () => {
  test('should persist theme across reloads', async ({ page, themePage }) => {
    await themePage.openTab('settings');

    // Select Matrix Green theme
    await themePage.selectTheme('matrix');

    // Verify theme applied
    await expect(themePage.documentRoot).toHaveAttribute('data-theme', 'matrix');

    // Reload page
    await page.reload();

    // Switch to Settings tab again
    await themePage.openTab('settings');

    // Verify Matrix Green still selected
    await expect(themePage.themeRadio('matrix')).toBeChecked();

    // Verify theme still applied
    await expect(themePage.documentRoot).toHaveAttribute('data-theme', 'matrix');
  });

  test('should change visual appearance', async ({ themePage }) => {
    await themePage.openTab('settings');

    // Verify default theme is cyan
    await expect(themePage.documentRoot).toHaveAttribute('data-theme', 'cyan');

    await expect(themePage.themeRadio('cyan')).toBeChecked();

    // Select Sunset Orange theme
    await themePage.selectTheme('sunset');

    // Verify theme changed to sunset
    await expect(themePage.documentRoot).toHaveAttribute('data-theme', 'sunset');

    // Verify RadioGroup shows Sunset as checked
    await expect(themePage.themeRadio('sunset')).toBeChecked();
  });
});
