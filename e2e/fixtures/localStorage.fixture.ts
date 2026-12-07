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
import { buildSeededState, NAME_STORE_KEY, NAME_STORE_VERSION } from '../utils/storage';

type AppFixtures = {
  /** Selection records written to localStorage before the app loads; set with test.use. */
  seededHistory: number;
  openApp: undefined;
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
  seededHistory: [0, { option: true }],
  // Every test gets a fresh browser context, so localStorage starts empty without a manual clear
  openApp: [
    async ({ page, seededHistory }, use) => {
      if (seededHistory > 0) {
        // Init scripts run on every load, so only write while the store is still empty
        await page.addInitScript(
          ({ storeKey, state, version }) => {
            if (localStorage.getItem(storeKey)) return;
            localStorage.setItem(storeKey, JSON.stringify({ state, version }));
          },
          {
            storeKey: NAME_STORE_KEY,
            state: buildSeededState(seededHistory),
            version: NAME_STORE_VERSION,
          }
        );
      }
      await page.goto('/');
      await use(undefined);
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
