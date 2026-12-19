import { expect, test } from '../fixtures/localStorage.fixture';
import { isoDayOffset, toLocalIsoDay } from '../utils/dates';

/**
 * Week blocks follow the calendar, so a cycle opening on a Monday two weeks back spans exactly
 * five whole weeks whichever day the suite runs on, and today always lands in week 3.
 */
function mondayAnchoredCycle(): { start: string; end: string } {
  const monday = new Date();
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) - 14);
  const end = new Date(monday);
  end.setDate(end.getDate() + 34);
  return { start: toLocalIsoDay(monday), end: toLocalIsoDay(end) };
}

test.describe('Cycles management', () => {
  test('should add a cycle and show the widget with the current position', async ({
    cyclesPage,
  }) => {
    const { start, end } = mondayAnchoredCycle();
    await cyclesPage.openTab('cycles');
    await cyclesPage.addCycle('Cycle 2', start, end, 2);

    await expect(cyclesPage.widget).toBeVisible();
    await expect(cyclesPage.widget).toContainText('IN CYCLE');
    await expect(cyclesPage.widget).toContainText('WEEK 3');
    await expect(cyclesPage.widget).toContainText('TO COOLDOWN');
  });

  test('should persist cycles across a reload and delete them', async ({ cyclesPage, page }) => {
    await cyclesPage.openTab('cycles');
    await cyclesPage.addCycle('Cycle 2', isoDayOffset(-7), isoDayOffset(21), 1);

    await page.reload();
    await cyclesPage.openTab('cycles');
    await expect(cyclesPage.cycleDeleteButtons).toHaveCount(1);
    await expect(cyclesPage.widget).toBeVisible();

    await cyclesPage.deleteCycle('Cycle 2');
    await expect(cyclesPage.cycleDeleteButtons).toHaveCount(0);
    await expect(cyclesPage.widget).toBeHidden();
  });

  test('should edit a cycle and persist the change across a reload', async ({
    cyclesPage,
    page,
  }) => {
    await cyclesPage.openTab('cycles');
    await cyclesPage.addCycle('Cycle 2', isoDayOffset(-14), isoDayOffset(20), 2);

    await cyclesPage.editCycle('Cycle 2', { name: 'Cycle 2 Revised', end: isoDayOffset(30) });

    await expect(cyclesPage.addCycleButton).toBeVisible();
    await expect(page.getByRole('button', { name: 'Delete Cycle 2 Revised' })).toBeVisible();
    await expect(cyclesPage.cycleDeleteButtons).toHaveCount(1);

    await page.reload();
    await cyclesPage.openTab('cycles');
    await expect(page.getByRole('button', { name: 'Delete Cycle 2 Revised' })).toBeVisible();
    await expect(cyclesPage.widget).toContainText('30 DAYS');
  });
  test('should reload the event duration and holiday flag into the edit form', async ({
    cyclesPage,
    page,
  }) => {
    await cyclesPage.openTab('cycles');
    await cyclesPage.addCycle('Cycle 2', isoDayOffset(-7), isoDayOffset(21), 1);
    await cyclesPage.addEvent('Launch Week', isoDayOffset(1), 3, true);

    await page.reload();
    await cyclesPage.openTab('cycles');
    await page.getByRole('button', { name: 'Edit Launch Week' }).click();
    await expect(cyclesPage.eventStartInput).toHaveText(isoDayOffset(1));
    await expect(cyclesPage.eventDurationInput).toHaveValue('3');
    await expect(cyclesPage.holidaySwitch).toBeChecked();
  });
});
