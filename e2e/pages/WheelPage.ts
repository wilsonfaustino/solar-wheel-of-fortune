import { expect, type Locator, type Page } from '@playwright/test';
import { NAME_STORE_KEY } from '../utils/storage';
import { BasePage } from './BasePage';

export class WheelPage extends BasePage {
  readonly centerButton: Locator;
  readonly wheelContainer: Locator;
  readonly nameLabels: Locator;
  readonly labelTexts: Locator;
  readonly toast: Locator;

  constructor(page: Page) {
    super(page);
    this.centerButton = page.getByRole('button', {
      name: /randomize selection/i,
    });
    this.wheelContainer = page.locator('svg').filter({ hasText: 'Wheel of Fortune' });
    this.nameLabels = page.locator('g[data-index]');
    this.labelTexts = page.locator('g[data-index] text');
    this.toast = page.locator('.toast-container').first();
  }

  async spin() {
    await this.spinWith(() => this.centerButton.click());
  }

  async spinViaKeyboard() {
    await this.spinWith(() => this.pressSpace());
  }

  /** Each spin appends one history record, so the stored count marks the end of the spin. */
  private async spinWith(trigger: () => Promise<void>) {
    const recordsBefore = await this.storedHistoryCount();
    await trigger();
    await expect.poll(() => this.storedHistoryCount(), { timeout: 10000 }).toBe(recordsBefore + 1);
  }

  private async storedHistoryCount(): Promise<number> {
    return await this.page.evaluate((storeKey) => {
      const stored = localStorage.getItem(storeKey);
      return stored ? JSON.parse(stored).state.history.length : 0;
    }, NAME_STORE_KEY);
  }

  async getSelectedName(): Promise<string | null> {
    await this.toast.waitFor({ timeout: 10000 });
    return await this.toast.textContent();
  }

  async verifyNamesDisplayed(count: number) {
    await expect(this.nameLabels).toHaveCount(count);
  }

  async isSpinning(): Promise<boolean> {
    return await this.centerButton.isDisabled();
  }
}
