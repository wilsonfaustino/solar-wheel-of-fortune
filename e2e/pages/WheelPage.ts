import { expect, type Locator, type Page } from '@playwright/test';
import { NAME_STORE_KEY } from '../utils/storage';
import { BasePage } from './BasePage';

export class WheelPage extends BasePage {
  readonly spinButton: Locator;
  readonly nameLabels: Locator;
  readonly labelTexts: Locator;
  /** Persistent result panel; replaces the old selection toast. */
  readonly result: Locator;
  /** NameLabel renders the selected name with weight 600; there is no selected attribute. */
  readonly selectedLabel: Locator;

  constructor(page: Page) {
    super(page);
    this.spinButton = page.getByRole('button', { name: /^spin( again)?$/i });
    this.nameLabels = page.locator('g[data-index]');
    this.labelTexts = page.locator('g[data-index] text');
    this.result = page.getByTestId('wheel-result');
    this.selectedLabel = page.locator('g[data-index] text[font-weight="600"]');
  }

  async spin() {
    await this.spinWith(() => this.spinButton.click());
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
    await this.result.waitFor({ state: 'visible', timeout: 10000 });
    return (await this.result.textContent())?.trim() ?? null;
  }

  async verifyNamesDisplayed(count: number) {
    await expect(this.nameLabels).toHaveCount(count);
  }
}
