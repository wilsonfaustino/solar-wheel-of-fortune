import { expect, test } from '../fixtures/localStorage.fixture';

test.describe('Mobile Sidebar', () => {
  test.use({ viewport: { width: 375, height: 667 } });

  test('should open drawer on mobile header button', async ({ mobilePage, historyPage }) => {
    // Verify hamburger menu button visible
    await expect(mobilePage.menuButton).toBeVisible();

    // Open drawer
    await mobilePage.openDrawer();

    // Verify drawer visible
    await expect(mobilePage.drawer).toBeVisible();
    await expect(mobilePage.drawer.getByRole('heading', { name: 'Manage wheel' })).toBeVisible();

    // Verify drawer contains History tab by trying to switch
    await historyPage.openTab('history');
    await expect(historyPage.noHistoryMessage).toBeVisible();
  });

  test('should close drawer on overlay click', async ({ mobilePage }) => {
    // Open drawer
    await mobilePage.openDrawer();

    // Verify drawer open
    await expect(mobilePage.drawer).toBeVisible();

    // Close via overlay click
    await mobilePage.closeDrawerViaOverlay();

    // Verify drawer closed
    await expect(mobilePage.drawer).toBeHidden();
  });

  test('should render as a bottom sheet and close with its close button', async ({
    mobilePage,
    page,
  }) => {
    await mobilePage.openDrawer();

    const viewport = page.viewportSize();
    if (!viewport) throw new Error('Viewport is not set');
    // Open spring animation settles with the sheet touching the bottom edge
    await expect
      .poll(async () => {
        const box = await mobilePage.drawer.boundingBox();
        return box ? Math.round(box.y + box.height) : 0;
      })
      .toBe(viewport.height);

    const sheetBox = await mobilePage.drawer.boundingBox();
    expect(sheetBox?.width).toBeLessThanOrEqual(viewport.width);
    expect(sheetBox?.y).toBeGreaterThan(0);

    await page.getByRole('button', { name: 'Close sidebar' }).click();
    await expect(mobilePage.drawer).toBeHidden();
  });

  test('creates an empty wheel and switches lists from the header', async ({
    page,
    mobilePage,
    wheelPage,
  }) => {
    await page.getByRole('button', { name: 'Create your own wheel' }).click();
    await page.getByRole('textbox', { name: 'List name' }).fill('Team');
    await page.getByRole('button', { name: 'Create', exact: true }).click();
    await page.getByRole('button', { name: 'Add names' }).click();
    await expect(mobilePage.drawer).toBeVisible();
    await page.getByLabel('Close sidebar').click();
    await page.getByRole('combobox', { name: 'Active list' }).selectOption({ index: 0 });
    await wheelPage.verifyNamesDisplayed(12);
    await expect(wheelPage.spinButton).toBeEnabled();
  });
});
