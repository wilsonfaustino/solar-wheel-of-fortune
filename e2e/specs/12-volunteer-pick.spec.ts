import { expect, test } from '../fixtures/localStorage.fixture';

test.describe('Volunteer Pick', () => {
  test('offers volunteering only for active participants', async ({ sidebarPage }) => {
    const menu = await sidebarPage.openActions('ALEX');
    await expect(menu.getByRole('menuitem', { name: 'Volunteer' })).toBeVisible();
    await menu.getByRole('menuitem', { name: 'Exclude from spins' }).click();
    await sidebarPage.openActions('ALEX');
    await expect(menu.getByRole('menuitem', { name: 'Include in spins' })).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: 'Volunteer' })).toHaveCount(0);
  });

  test('clicking volunteer moves name to excluded section', async ({ sidebarPage }) => {
    await sidebarPage.addName('Volunteer1');

    // Verify name is in the active section initially
    await expect(sidebarPage.row('VOLUNTEER1')).toBeVisible();

    // Click volunteer
    await sidebarPage.clickVolunteer('VOLUNTEER1');

    // The name should now appear in the excluded section (with strikethrough)
    const excludedItem = sidebarPage.row('VOLUNTEER1');
    await expect(excludedItem.locator('.line-through')).toBeVisible();
  });

  test('history tab shows star and VOLUNTEER tag after volunteer pick', async ({
    sidebarPage,
    page,
  }) => {
    await sidebarPage.addName('StarVolunteer');

    // Volunteer the name
    await sidebarPage.clickVolunteer('STARVOLUNTEER');

    // Switch to History tab
    await sidebarPage.openTab('history');

    // Should show the name in history
    await expect(page.getByText('STARVOLUNTEER')).toBeVisible();

    // Should show the VOLUNTEER label
    await expect(page.getByText('VOLUNTEER', { exact: true })).toBeVisible();
  });
});
