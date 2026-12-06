import { expect, test } from '../fixtures/localStorage.fixture';

test.describe('Selection History', () => {
  test('should record selections after spins', async ({ wheelPage, historyPage }) => {
    await historyPage.switchToHistoryTab();
    const noHistoryVisible = await historyPage.isNoHistoryMessageVisible();
    expect(noHistoryVisible).toBe(true);

    await wheelPage.spin();
    await wheelPage.spin();
    await wheelPage.spin();

    await historyPage.switchToHistoryTab();
    const count = await historyPage.getHistoryCount();
    expect(count).toBe(3);
  });

  test.describe('with seeded history', () => {
    test.use({ seededHistory: 3 });

    test('should delete individual history item', async ({ historyPage }) => {
      await historyPage.switchToHistoryTab();
      await historyPage.waitForHistoryItems(3);

      await historyPage.deleteHistoryItem(0);

      await historyPage.waitForHistoryItems(2);
    });

    test('should clear all history with confirmation', async ({ historyPage }) => {
      await historyPage.switchToHistoryTab();
      await historyPage.waitForHistoryItems(3);

      await historyPage.clearAllHistory();

      await historyPage.waitForHistoryItems(0);
      await expect(historyPage.noHistoryMessage).toBeVisible();
    });

    test('should update stats correctly', async ({ historyPage }) => {
      await historyPage.switchToHistoryTab();
      const statsText = await historyPage.getStatsText();
      expect(statsText).toContain('3 total');
      expect(statsText).toContain('unique');
    });
  });
});
