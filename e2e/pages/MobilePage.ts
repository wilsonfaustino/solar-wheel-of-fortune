import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class MobilePage extends BasePage {
  readonly menuButton: Locator;
  readonly drawer: Locator;
  readonly drawerOverlay: Locator;

  constructor(page: Page) {
    super(page);
    // Hamburger menu button (only visible on mobile)
    this.menuButton = page.getByRole('button', { name: /toggle sidebar menu/i });
    // Bottom sheet dialog
    this.drawer = page.getByRole('dialog');
    // Overlay backdrop - Use specific class combination for the overlay
    this.drawerOverlay = page.locator('.fixed.inset-0.z-30.bg-black\\/70.backdrop-blur-sm');
  }

  async openDrawer() {
    await this.menuButton.click();
    await this.drawer.waitFor({ state: 'visible' });
  }

  async closeDrawerViaOverlay() {
    // The sheet leaves a strip of backdrop above it
    const overlayBox = await this.drawerOverlay.boundingBox();
    if (!overlayBox) throw new Error('Drawer overlay is not visible');
    await this.drawerOverlay.click({ position: { x: overlayBox.width - 10, y: 10 } });
    await this.drawer.waitFor({ state: 'hidden' });
  }
}
