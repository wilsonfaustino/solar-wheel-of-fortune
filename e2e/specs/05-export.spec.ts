import { expect, test } from '../fixtures/localStorage.fixture';

test.describe('Export Functionality', () => {
  // A real spin keeps one export on a fresh record, whose timestamp is a Date until reload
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

    test('should use custom filename', async ({ page, historyPage }) => {
      await historyPage.openTab('history');
      await historyPage.openExportModal();

      // Change filename using the id selector
      const filenameInput = page.locator('#filename');
      await filenameInput.clear();
      await filenameInput.fill('my-selections');

      // Wait for download
      const downloadPromise = page.waitForEvent('download');
      const downloadButton = page.getByRole('button', { name: /download/i });
      await downloadButton.click();

      const download = await downloadPromise;
      const filename = download.suggestedFilename();
      expect(filename).toContain('my-selections');
    });
  });
});
