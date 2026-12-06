import { DEFAULT_NAMES } from '../../src/constants/defaults';
import { expect, test } from '../fixtures/localStorage.fixture';

test.describe('Auto-Exclude Selected Names', () => {
  test('should auto-exclude name 2 seconds after selection', async ({ wheelPage }) => {
    // Verify initial state (12 names on wheel)
    await expect(wheelPage.labelTexts).toHaveCount(12);

    // Spin wheel
    await wheelPage.spin();

    // Verify toast appears immediately
    await expect(wheelPage.toast).toBeVisible();
    await expect(wheelPage.toast).toContainText(/selected/i);

    // Auto-exclusion fires 2 seconds after selection
    await expect(wheelPage.labelTexts).toHaveCount(11);
  });

  test('should exclude multiple names in sequence', async ({ wheelPage }) => {
    // Initial count
    await expect(wheelPage.labelTexts).toHaveCount(12);

    // Each spin excludes its pick 2 seconds later (12 -> 9)
    for (const expectedCount of [11, 10, 9]) {
      await wheelPage.spin();
      await expect(wheelPage.labelTexts).toHaveCount(expectedCount);
    }
  });

  test('should NOT exclude last remaining name', async ({ wheelPage, sidebarPage, page }) => {
    // Exclude every default name except ALEX
    for (const name of DEFAULT_NAMES.slice(1)) {
      await sidebarPage.excludeName(name);
    }

    // Verify only 1 name left on wheel
    await expect(wheelPage.labelTexts).toHaveCount(1);

    // Spin the wheel (should select the last name)
    await wheelPage.spin();

    // Wait 2.5 seconds for auto-exclusion timer
    await page.waitForTimeout(2500);

    // Verify last name NOT excluded (count still 1)
    await expect(wheelPage.labelTexts).toHaveCount(1);

    // Verify wheel still spinnable
    await expect(wheelPage.centerButton).toBeEnabled();
  });
});
