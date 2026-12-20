import { expect, test } from '../fixtures/localStorage.fixture';

test.describe('Name Exclusion and Editing', () => {
  test('exposes actions without hover and supports keyboard editing', async ({
    sidebarPage,
    page,
  }) => {
    const trigger = sidebarPage.row('ALEX').getByRole('button', { name: 'Actions for ALEX' });
    await expect(trigger).toBeVisible();
    await trigger.press('Space');
    await page.getByRole('menuitem', { name: 'Edit' }).click();
    const input = page.getByRole('textbox', { name: 'Edit ALEX' });
    await expect(input).toBeFocused();
    await input.fill('Rob');
    await input.press('Enter');
    await expect(sidebarPage.row('ROB')).toBeVisible();
    await expect(page.getByTestId('wheel-result')).toHaveCount(0);
  });

  test('should display selection count badge', async ({ wheelPage, sidebarPage }) => {
    await wheelPage.spin();
    const picked = await wheelPage.result.innerText();
    await expect(sidebarPage.row(picked).getByText('1x')).toBeVisible();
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
