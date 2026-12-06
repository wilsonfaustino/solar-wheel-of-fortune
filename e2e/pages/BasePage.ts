import type { Locator, Page } from '@playwright/test';

export class BasePage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async openTab(tab: 'history' | 'settings' | 'cycles') {
    await this.page.getByRole('button', { name: new RegExp(`${tab} tab`, 'i') }).click();
  }

  async pressEscape() {
    await this.page.keyboard.press('Escape');
  }

  async pressSpace() {
    await this.page.keyboard.press('Space');
  }

  /** Opens a DatePicker and clicks the local ISO day (YYYY-MM-DD). */
  async pickDate(trigger: Locator, isoDay: string) {
    const [year, month] = isoDay.split('-').map(Number);
    await trigger.click();
    await this.page.getByLabel('Choose the Year').selectOption(String(year));
    await this.page.getByLabel('Choose the Month').selectOption(String(month - 1));
    await this.page.locator(`[data-day="${isoDay}"] button`).click();
  }
}
