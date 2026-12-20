import { AUTO_EXCLUDE_DELAY_MS } from '../../src/utils/autoExclude';
import { expect, test } from '../fixtures/localStorage.fixture';

test.describe('Wheel result', () => {
  test.use({ fakeClock: true });

  test('keeps the winner after auto-exclusion removes its spoke', async ({ wheelPage }) => {
    await expect(wheelPage.spinButton).toHaveAccessibleName('Spin');
    await wheelPage.spin();

    const winner = await wheelPage.getSelectedName();
    expect(winner).toBeTruthy();
    await expect(wheelPage.spinButton).toHaveAccessibleName('Spin again');
    await expect(wheelPage.selectedLabel).toHaveCount(1);
    await expect(wheelPage.selectedLabel).toHaveText(winner as string);

    await wheelPage.page.clock.runFor(AUTO_EXCLUDE_DELAY_MS);

    await expect(wheelPage.labelTexts).toHaveCount(11);
    await expect(wheelPage.labelTexts.filter({ hasText: new RegExp(`^${winner}$`) })).toHaveCount(
      0
    );
    await expect(wheelPage.result).toHaveText(winner as string);
    await expect(wheelPage.selectedLabel).toHaveCount(0);
  });

  test('drops the winner when the list changes and ignores the pending auto-exclusion', async ({
    wheelPage,
    sidebarPage,
  }) => {
    await wheelPage.spin();
    await expect(wheelPage.result).toBeVisible();

    await sidebarPage.createList('Work');
    await sidebarPage.addName('Bob');
    await sidebarPage.addName('Carol');

    await expect(wheelPage.result).toHaveCount(0);
    await expect(wheelPage.spinButton).toHaveAccessibleName('Spin');

    await wheelPage.page.clock.runFor(AUTO_EXCLUDE_DELAY_MS);
    await wheelPage.verifyNamesDisplayed(2);
    await expect(wheelPage.result).toHaveCount(0);

    await wheelPage.spin();
    const workWinner = await wheelPage.getSelectedName();
    expect(['BOB', 'CAROL']).toContain(workWinner?.toUpperCase());

    await sidebarPage.switchToList('Default List');
    await wheelPage.verifyNamesDisplayed(12);
    await expect(wheelPage.result).toHaveCount(0);
    await expect(wheelPage.selectedLabel).toHaveCount(0);
  });
});
