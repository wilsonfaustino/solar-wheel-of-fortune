import { test as base, type Page } from '@playwright/test';
import {
  CyclesPage,
  HistoryPage,
  MobilePage,
  SettingsPage,
  SidebarPage,
  ThemePage,
  WheelPage,
} from '../pages';

type AppFixtures = {
  openApp: void;
  cyclesPage: CyclesPage;
  wheelPage: WheelPage;
  sidebarPage: SidebarPage;
  historyPage: HistoryPage;
  themePage: ThemePage;
  mobilePage: MobilePage;
  settingsPage: SettingsPage;
};

function pageObject<PageObject>(PageObjectClass: new (page: Page) => PageObject) {
  return async ({ page }: { page: Page }, use: (pageObject: PageObject) => Promise<void>) => {
    await use(new PageObjectClass(page));
  };
}

export const test = base.extend<AppFixtures>({
  // Every test gets a fresh browser context, so localStorage starts empty without a manual clear
  openApp: [
    async ({ page }, use) => {
      await page.goto('/');
      await use();
    },
    { auto: true },
  ],
  cyclesPage: pageObject(CyclesPage),
  wheelPage: pageObject(WheelPage),
  sidebarPage: pageObject(SidebarPage),
  historyPage: pageObject(HistoryPage),
  themePage: pageObject(ThemePage),
  mobilePage: pageObject(MobilePage),
  settingsPage: pageObject(SettingsPage),
});

export { expect } from '@playwright/test';
