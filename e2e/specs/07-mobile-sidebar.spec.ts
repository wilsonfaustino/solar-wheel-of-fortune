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
});
