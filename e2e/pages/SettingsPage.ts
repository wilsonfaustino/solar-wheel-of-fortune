import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class SettingsPage extends BasePage {
  readonly autoExcludeSwitch: Locator;
  readonly clearSelectionSwitch: Locator;
  readonly soundSwitch: Locator;

  constructor(page: Page) {
    super(page);
    // Use IDs from SettingsPanel component
    this.autoExcludeSwitch = page.locator('#auto-exclude');
    this.clearSelectionSwitch = page.locator('#clear-selection-after-exclude');
    this.soundSwitch = page.locator('#sound-enabled');
  }

  async toggleAutoExclude() {
    await this.autoExcludeSwitch.click();
  }

  async toggleClearSelection() {
    await this.clearSelectionSwitch.click();
  }

  async toggleSound() {
    await this.soundSwitch.click();
  }

  async getSettingsFromStorage(): Promise<{
    autoExcludeEnabled: boolean;
    clearSelectionAfterExclude: boolean;
    soundEnabled: boolean;
  }> {
    return await this.page.evaluate(() => {
      const stored = localStorage.getItem('settings-storage');
      if (!stored) {
        return {
          autoExcludeEnabled: true,
          clearSelectionAfterExclude: false,
          soundEnabled: false,
        };
      }
      const parsed = JSON.parse(stored);
      return {
        autoExcludeEnabled: parsed.state.autoExcludeEnabled,
        clearSelectionAfterExclude: parsed.state.clearSelectionAfterExclude,
        soundEnabled: parsed.state.soundEnabled,
      };
    });
  }
}
