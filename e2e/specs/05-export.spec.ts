import { expect, test } from '../fixtures/localStorage.fixture';

test.describe('Export Functionality', () => {
  // A real spin keeps one export on a fresh record, made in this session rather than seeded
  test('should export history as CSV', async ({ page, wheelPage, historyPage }) => {
    await wheelPage.spin();
    await historyPage.openTab('history');
    await historyPage.openExportModal();

    // CSV format is default, just download
    const downloadPromise = page.waitForEvent('download');
    const downloadButton = page.getByRole('button', { name: /download/i });
    await downloadButton.click();

    const download = await downloadPromise;
    const filename = download.suggestedFilename();
    expect(filename).toMatch(/selections_.*\.csv/);
  });

  test.describe('with seeded history', () => {
    test.use({ seededHistory: 3 });

    test('should export history as JSON', async ({ page, historyPage }) => {
      await historyPage.openTab('history');
      await historyPage.openExportModal();

      // Select JSON format by clicking the JSON button
      const jsonButton = page.getByRole('button', { name: /^JSON$/i });
      await jsonButton.click();

      // Wait for download
      const downloadPromise = page.waitForEvent('download');
      const downloadButton = page.getByRole('button', { name: /download/i });
      await downloadButton.click();

      const download = await downloadPromise;
      const filename = download.suggestedFilename();
      expect(filename).toMatch(/selections_.*\.json/);
    });
  });
});
