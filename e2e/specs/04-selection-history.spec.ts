import { expect, test } from '../fixtures/localStorage.fixture';

test.describe('Selection History', () => {
  test('should record selections after spins', async ({ wheelPage, historyPage }) => {
    await historyPage.openTab('history');
    await expect(historyPage.noHistoryMessage).toBeVisible();

    // Wait for each auto-exclusion so it never shrinks the wheel during the next spin
    for (const namesLeft of [11, 10, 9]) {
      await wheelPage.spin();
      await expect(wheelPage.labelTexts).toHaveCount(namesLeft);
    }

    await historyPage.openTab('history');
    await historyPage.waitForHistoryItems(3);
  });

  test.describe('with seeded history', () => {
    test.use({ seededHistory: 3 });

    test('should delete individual history item', async ({ historyPage }) => {
      await historyPage.openTab('history');
      await historyPage.waitForHistoryItems(3);

      await historyPage.deleteHistoryItem(0);

      await historyPage.waitForHistoryItems(2);
    });

    test('should clear all history with confirmation', async ({ historyPage }) => {
      await historyPage.openTab('history');
      await historyPage.waitForHistoryItems(3);

      await historyPage.clearAllHistory();

      await historyPage.waitForHistoryItems(0);
      await expect(historyPage.noHistoryMessage).toBeVisible();
    });

    test('should update stats correctly', async ({ historyPage }) => {
      await historyPage.openTab('history');
      const statsText = await historyPage.getStatsText();
      expect(statsText).toContain('3 total');
      expect(statsText).toContain('unique');
    });
  });
});
