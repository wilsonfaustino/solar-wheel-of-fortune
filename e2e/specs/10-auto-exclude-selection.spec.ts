import { expect, test } from '../fixtures/localStorage.fixture';

test.describe('Auto-Exclude Selected Names', () => {
  test('should auto-exclude name 2 seconds after selection', async ({ wheelPage, page }) => {
    // Verify initial state (12 names on wheel)
    const initialCount = await page.locator('g[data-index] text').count();
    expect(initialCount).toBe(12);

    // Spin wheel
    await wheelPage.spin();

    // Verify toast appears immediately
    const toast = page.locator('.toast-container').first();
    await expect(toast).toBeVisible();
    await expect(toast).toContainText(/selected/i);

    // Auto-exclusion fires 2 seconds after selection
    await expect(page.locator('g[data-index] text')).toHaveCount(11);
  });

  test('should exclude multiple names in sequence', async ({ wheelPage, page }) => {
    // Initial count
    const initialCount = await page.locator('g[data-index] text').count();
    expect(initialCount).toBe(12);

    // Each spin excludes its pick 2 seconds later (12 -> 9)
    for (const expectedCount of [11, 10, 9]) {
      await wheelPage.spin();
      await expect(page.locator('g[data-index] text')).toHaveCount(expectedCount);
    }
  });

  test('should show toast immediately and then exclude after delay', async ({
    wheelPage,
    page,
  }) => {
    // Get initial count
    const initialCount = await page.locator('g[data-index] text').count();
    expect(initialCount).toBe(12);

    // Spin wheel
    await wheelPage.spin();

    // Toast should appear immediately after spin completes
    const toast = page.locator('.toast-container').first();
    await expect(toast).toBeVisible();
    await expect(toast).toContainText(/selected/i);

    // Name should be excluded after the 2 second delay
    await expect(page.locator('g[data-index] text')).toHaveCount(11);
  });

  test('should NOT exclude last remaining name', async ({ wheelPage, sidebarPage, page }) => {
    // Exclude 11 names manually, leaving only 1 (correct default names)
    const namesToExclude = [
      'JORDAN',
      'CASEY',
      'MORGAN',
      'RILEY',
      'AVERY',
      'TAYLOR',
      'SKYLAR',
      'QUINN',
      'SAGE',
      'ROWAN',
      'DAKOTA',
    ];

    for (const name of namesToExclude) {
      await sidebarPage.excludeName(name);
    }

    // Verify only 1 name left on wheel
    await expect(page.locator('g[data-index] text')).toHaveCount(1);

    // Spin the wheel (should select the last name)
    await wheelPage.spin();

    // Wait 2.5 seconds for auto-exclusion timer
    await page.waitForTimeout(2500);

    // Verify last name NOT excluded (count still 1)
    const countAfter = await page.locator('g[data-index] text').count();
    expect(countAfter).toBe(1);

    // Verify wheel still spinnable
    await expect(wheelPage.centerButton).toBeEnabled();
  });
});
