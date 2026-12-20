import { expect, test } from '../fixtures/localStorage.fixture';

test.describe('Presentation mode', () => {
  test.beforeEach(async ({ page }) => {
    // Headless Chromium rejects or ignores fullscreen requests; the layout must work without them
    await page.addInitScript(() => {
      Object.defineProperty(document, 'fullscreenEnabled', { value: false });
    });
    await page.reload();
  });

  test('hides the sidebar, keeps the wheel working and exits through the button', async ({
    page,
    sidebarPage,
    wheelPage,
  }) => {
    const enterButton = page.getByRole('button', { name: 'Enter presentation mode' });
    await expect(sidebarPage.addNameInput).toBeVisible();

    await enterButton.click();

    const exitButton = page.getByRole('button', { name: 'Exit presentation mode' });
    await expect(exitButton).toBeVisible();
    await expect(sidebarPage.addNameInput).toBeHidden();
    await expect(wheelPage.spinButton).toBeVisible();

    await wheelPage.spin();
    await expect(wheelPage.result).toBeVisible();
    await expect(wheelPage.spinButton).toHaveAccessibleName('Spin again');

    await exitButton.click();

    await expect(enterButton).toBeVisible();
    await expect(sidebarPage.addNameInput).toBeVisible();
    await expect(wheelPage.result).toBeVisible();
  });

  test('exits with Escape', async ({ page, sidebarPage, wheelPage }) => {
    await page.getByRole('button', { name: 'Enter presentation mode' }).click();
    await expect(sidebarPage.addNameInput).toBeHidden();

    await wheelPage.pressEscape();

    await expect(page.getByRole('button', { name: 'Enter presentation mode' })).toBeVisible();
    await expect(sidebarPage.addNameInput).toBeVisible();
  });

  test('spins with Space while presenting', async ({ page, wheelPage }) => {
    await page.getByRole('button', { name: 'Enter presentation mode' }).click();
    await wheelPage.spinViaKeyboard();
    await expect(wheelPage.result).toBeVisible();
  });
});
