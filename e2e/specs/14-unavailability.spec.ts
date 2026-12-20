import { DEFAULT_NAMES } from '../../src/constants/defaults';
import { expect, test } from '../fixtures/localStorage.fixture';
import { isoDayOffset } from '../utils/dates';

test.describe('Unavailability', () => {
  test.describe('with ALEX the only available name', () => {
    test.use({ seededUnavailableToday: DEFAULT_NAMES.slice(1) });

    test('keeps unavailable names greyed on the wheel and only selects available ones', async ({
      wheelPage,
      page,
    }) => {
      await wheelPage.verifyNamesDisplayed(12);
      await expect(page.locator('g[data-index] text[data-unavailable="true"]')).toHaveCount(11);

      await wheelPage.spin();

      expect(await wheelPage.getSelectedName()).toContain('ALEX');
    });
  });

  test.describe('with every name unavailable', () => {
    test.use({ seededUnavailableToday: DEFAULT_NAMES });

    test('swaps spin for a manage names action when every name is unavailable', async ({
      wheelPage,
      page,
    }) => {
      await expect(wheelPage.spinButton).toHaveCount(0);
      await expect(page.getByRole('button', { name: 'Manage names' })).toBeEnabled();
    });
  });

  test('greys a name during a date range and restores it when marked available', async ({
    sidebarPage,
    wheelPage,
  }) => {
    await sidebarPage.setUnavailability('ALEX', isoDayOffset(-1), isoDayOffset(2));

    const alexOnWheel = wheelPage.labelTexts.filter({ hasText: 'ALEX' });
    await expect(alexOnWheel).toHaveAttribute('data-unavailable', 'true');
    await expect(sidebarPage.row('ALEX')).toContainText('BACK');

    await sidebarPage.markAvailable('ALEX');

    await expect(alexOnWheel).not.toHaveAttribute('data-unavailable');
  });

  test('keeps a name available before its range starts', async ({ sidebarPage, wheelPage }) => {
    await sidebarPage.setUnavailability('ALEX', isoDayOffset(3), isoDayOffset(5));

    await expect(wheelPage.labelTexts.filter({ hasText: 'ALEX' })).not.toHaveAttribute(
      'data-unavailable'
    );
    await expect(sidebarPage.row('ALEX')).not.toContainText('BACK');
  });

  test('shows the picked icon and total day count and keeps them after reload', async ({
    sidebarPage,
    page,
  }) => {
    await sidebarPage.setUnavailability('ALEX', isoDayOffset(0), isoDayOffset(4), 'VACATION');

    const alexRow = sidebarPage.row('ALEX');
    await expect(sidebarPage.rowIcon('ALEX', 'VACATION')).toBeVisible();
    await expect(alexRow).toContainText('5 DAYS');

    await page.reload();

    await expect(sidebarPage.rowIcon('ALEX', 'VACATION')).toBeVisible();
    await expect(alexRow).toContainText('5 DAYS');
  });

  test('shows the icon without a day count for today only', async ({ sidebarPage }) => {
    await sidebarPage.markUnavailableToday('ALEX', 'SICK');

    await expect(sidebarPage.rowIcon('ALEX', 'SICK')).toBeVisible();
    await expect(sidebarPage.row('ALEX')).not.toContainText('DAYS');
  });

  test('shows the icon text as a tooltip on hover', async ({ sidebarPage, page }) => {
    await sidebarPage.setUnavailability('ALEX', isoDayOffset(0), isoDayOffset(2), 'VACATION');

    await sidebarPage.rowIcon('ALEX', 'VACATION').hover();

    await expect(page.getByRole('tooltip')).toHaveText('VACATION');
  });
});
