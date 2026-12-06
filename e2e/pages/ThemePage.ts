import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

const THEME_LABELS = {
  cyan: /cyan pulse/i,
  matrix: /matrix green/i,
  sunset: /sunset orange/i,
};

type ThemeId = keyof typeof THEME_LABELS;

export class ThemePage extends BasePage {
  /** The app writes the active theme to data-theme on the html element. */
  readonly documentRoot: Locator;

  constructor(page: Page) {
    super(page);
    this.documentRoot = page.locator('html');
  }

  themeRadio(theme: ThemeId): Locator {
    return this.page.getByRole('radio', { name: THEME_LABELS[theme] });
  }

  async selectTheme(theme: ThemeId) {
    await this.themeRadio(theme).click();
  }
}
