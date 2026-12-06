import { expect, type Locator, type Page } from '@playwright/test';
import { NAME_STORE_KEY } from '../utils/storage';
import { BasePage } from './BasePage';

export class WheelPage extends BasePage {
  readonly centerButton: Locator;
  readonly wheelContainer: Locator;
  readonly nameLabels: Locator;

  constructor(page: Page) {
    super(page);
    this.centerButton = page.getByRole('button', {
      name: /randomize selection/i,
    });
    this.wheelContainer = page.locator('svg').filter({ hasText: 'Wheel of Fortune' });
    this.nameLabels = page.locator('g[data-index]');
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
    const toast = this.page.locator('.toast-container').first();
    await toast.waitFor({ timeout: 10000 });
    const text = await toast.textContent();
    return text;
  }

  async verifyNamesDisplayed(count: number) {
    await expect(this.nameLabels).toHaveCount(count);
  }

  async isSpinning(): Promise<boolean> {
    return await this.centerButton.isDisabled();
  }
}
