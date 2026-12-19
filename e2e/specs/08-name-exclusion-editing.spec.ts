import { expect, test } from '../fixtures/localStorage.fixture';

test.describe('Name Exclusion and Editing', () => {
  test('should reveal the row actions on hover', async ({ sidebarPage }) => {
    // Wait for name list to load
    await expect(sidebarPage.nameItems).toHaveCount(12);

    const nameItem = sidebarPage.row('ALEX');
    const excludeButton = nameItem.getByRole('button', { name: /exclude/i });
    // The row actions are always rendered and fade in on hover, which toBeVisible ignores
    const rowActions = excludeButton.locator('..');

    await expect(rowActions).toHaveCSS('opacity', '0');

    await nameItem.hover();

    await expect(rowActions).toHaveCSS('opacity', '1');
    await expect(nameItem.getByRole('button', { name: /edit alex/i })).toBeVisible();
  });

  test('should display selection count badge', async ({ wheelPage, page }) => {
    // Spin wheel to select ALEX
    await wheelPage.spin();

    // Check if any name has a selection badge (count badge)
    await expect(page.locator('.group .px-2.py-0\\.5').first()).toBeVisible();
  });

  test('should exclude name from wheel', async ({ sidebarPage, wheelPage }) => {
    // Verify initial name count in sidebar (12 names)
    await expect(sidebarPage.nameItems).toHaveCount(12);

    // Verify initial wheel has 12 name labels
    await expect(wheelPage.labelTexts).toHaveCount(12);

    // Exclude first name (ALEX)
    await sidebarPage.excludeName('ALEX');

    // Verify wheel count decreased to 11
    await expect(wheelPage.labelTexts).toHaveCount(11);

    // Verify ALEX is no longer visible on wheel
    const wheelText = await wheelPage.labelTexts.allTextContents();
    expect(wheelText).not.toContain('ALEX');
  });
});
