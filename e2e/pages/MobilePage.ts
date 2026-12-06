import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class MobilePage extends BasePage {
  readonly menuButton: Locator;
  readonly drawer: Locator;
  readonly drawerCloseButton: Locator;
  readonly drawerOverlay: Locator;

  constructor(page: Page) {
    super(page);
    // Hamburger menu button (only visible on mobile)
    this.menuButton = page.getByRole('button', { name: /toggle sidebar menu/i });
    // Drawer dialog
    this.drawer = page.getByRole('dialog');
    // Close button inside drawer
    this.drawerCloseButton = this.drawer.getByRole('button', { name: /close sidebar/i });
    // Overlay backdrop - Use specific class combination for the overlay
    this.drawerOverlay = page.locator('.fixed.inset-0.z-30.bg-black\\/70.backdrop-blur-sm');
  }

  async setMobileViewport() {
    await this.page.setViewportSize({ width: 375, height: 667 });
  }

  async setDesktopViewport() {
    await this.page.setViewportSize({ width: 1280, height: 720 });
  }

  async openDrawer() {
    await this.menuButton.click();
    await this.drawer.waitFor({ state: 'visible' });
  }

  async closeDrawerViaButton() {
    await this.drawerCloseButton.click();
    await this.drawer.waitFor({ state: 'hidden' });
  }

  async closeDrawerViaOverlay() {
    // The drawer covers the overlay's left side, so click near its right edge
    const overlayBox = await this.drawerOverlay.boundingBox();
    if (!overlayBox) throw new Error('Drawer overlay is not visible');
    await this.drawerOverlay.click({ position: { x: overlayBox.width - 10, y: 10 } });
    await this.drawer.waitFor({ state: 'hidden' });
  }

  async isDrawerVisible(): Promise<boolean> {
    return await this.drawer.isVisible();
  }

  async isMenuButtonVisible(): Promise<boolean> {
    return await this.menuButton.isVisible();
  }
}
