import { expect, test } from '../fixtures/localStorage.fixture';

test.describe('Name Exclusion and Editing', () => {
  test('should show edit and exclude buttons on hover', async ({ sidebarPage }) => {
    // Wait for name list to load
    await expect(sidebarPage.nameItems).toHaveCount(12);

    // Find the name item containing ALEX
    const nameItem = sidebarPage.row('ALEX');

    // Hover over the item
    await nameItem.hover();

    // Verify edit button is visible
    const editButton = nameItem.getByRole('button', { name: /edit alex/i });
    await expect(editButton).toBeVisible();

    // Verify exclude button is visible
    const excludeButton = nameItem.getByRole('button', { name: /exclude/i });
    await expect(excludeButton).toBeVisible();

    // Verify delete button is visible
    const deleteButton = nameItem.getByRole('button', { name: /delete/i });
    await expect(deleteButton).toBeVisible();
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
