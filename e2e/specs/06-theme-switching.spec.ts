import { expect, test } from '../fixtures/localStorage.fixture';

test.describe('Theme Switching', () => {
  test('should switch theme and keep it across reloads', async ({ page, themePage }) => {
    await themePage.openTab('settings');

    await expect(themePage.documentRoot).toHaveAttribute('data-theme', 'cyan');
    await expect(themePage.themeRadio('cyan')).toBeChecked();

    await themePage.selectTheme('matrix');

    await expect(themePage.documentRoot).toHaveAttribute('data-theme', 'matrix');
    await expect(themePage.themeRadio('matrix')).toBeChecked();

    await page.reload();
    await themePage.openTab('settings');

    await expect(themePage.themeRadio('matrix')).toBeChecked();
    await expect(themePage.documentRoot).toHaveAttribute('data-theme', 'matrix');
  });
});
