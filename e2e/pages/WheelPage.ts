import { expect, type Locator, type Page } from '@playwright/test';
import { NAME_STORE_KEY } from '../utils/storage';
import { BasePage } from './BasePage';

export class WheelPage extends BasePage {
  readonly centerButton: Locator;
  readonly nameLabels: Locator;
  readonly labelTexts: Locator;
  readonly toast: Locator;
  /** NameLabel renders the selected name with weight 600; there is no selected attribute. */
  readonly selectedLabel: Locator;

  constructor(page: Page) {
    super(page);
    this.centerButton = page.getByRole('button', {
      name: /randomize selection/i,
    });
    this.nameLabels = page.locator('g[data-index]');
    this.labelTexts = page.locator('g[data-index] text');
    this.toast = page.locator('.toast-container').first();
    this.selectedLabel = page.locator('g[data-index] text[font-weight="600"]');
  }

  async spin() {
    await this.spinWith(() => this.centerButton.click());
  }

  async spinViaKeyboard() {
    await this.spinWith(() => this.pressSpace());
  }

  /** Each spin appends a record to the active list history; the count alone stalls once the 100-record cap trims. */
  private async spinWith(trigger: () => Promise<void>) {
    const lastRecordBefore = await this.lastStoredRecordId();
    await trigger();
    await expect
      .poll(() => this.lastStoredRecordId(), { timeout: 10000 })
      .not.toBe(lastRecordBefore);
  }

  private async lastStoredRecordId(): Promise<string | null> {
    return await this.page.evaluate((storeKey) => {
      const stored = localStorage.getItem(storeKey);
      if (!stored) return null;
      const { lists, activeListId } = JSON.parse(stored).state;
      const activeList = lists.find((list: { id: string }) => list.id === activeListId);
      return activeList?.history.at(-1)?.id ?? null;
    }, NAME_STORE_KEY);
  }

  async getSelectedName(): Promise<string | null> {
    await this.toast.waitFor({ timeout: 10000 });
    return await this.toast.textContent();
  }

  async verifyNamesDisplayed(count: number) {
    await expect(this.nameLabels).toHaveCount(count);
  }
}
