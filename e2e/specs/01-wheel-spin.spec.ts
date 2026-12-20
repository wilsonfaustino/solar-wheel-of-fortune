import { expect, test } from '../fixtures/localStorage.fixture';

test.describe('Wheel Spin Animation', () => {
  test('should spin wheel on center button click', async ({ wheelPage }) => {
    // Default list has 12 names
    await wheelPage.verifyNamesDisplayed(12);

    // Click center button to spin
    await wheelPage.spin();

    const selectedName = await wheelPage.getSelectedName();
    expect(selectedName).toBeTruthy();
    await expect(wheelPage.spinButton).toHaveAccessibleName('Spin again');
  });

  test('should spin wheel on Space key press', async ({ wheelPage }) => {
    // Press Space to trigger spin
    await wheelPage.spinViaKeyboard();

    await expect(wheelPage.result).toBeVisible();
  });

  test.describe('with the spin animation', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });

    test('should disable button during spin and select a name at the end', async ({
      wheelPage,
    }) => {
      // Start spin without awaiting completion
      void wheelPage.spinButton.click();

      await expect(wheelPage.spinButton).toBeDisabled();
      await expect(wheelPage.spinButton).toBeEnabled({ timeout: 10000 });
      await expect(wheelPage.result).toBeVisible();
    });
  });
});
