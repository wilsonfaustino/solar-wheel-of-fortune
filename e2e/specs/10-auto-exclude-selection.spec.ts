import { AUTO_EXCLUDE_DELAY_MS } from '../../src/utils/autoExclude';
import { expect, test } from '../fixtures/localStorage.fixture';

test.describe('Auto-Exclude Selected Names', () => {
  test.use({ fakeClock: true });

  test('should auto-exclude name 2 seconds after selection', async ({ wheelPage, page }) => {
    await expect(wheelPage.labelTexts).toHaveCount(12);

    await wheelPage.spin();

    await expect(wheelPage.toast).toContainText(/selected/i);

    await page.clock.runFor(AUTO_EXCLUDE_DELAY_MS);

    await expect(wheelPage.labelTexts).toHaveCount(11);
  });
});
