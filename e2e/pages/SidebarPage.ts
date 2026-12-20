import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class SidebarPage extends BasePage {
  readonly addNameInput: Locator;
  readonly addButton: Locator;
  readonly bulkImportButton: Locator;
  readonly listSelector: Locator;
  readonly listMenu: Locator;
  readonly nameItems: Locator;

  constructor(page: Page) {
    super(page);
    this.addNameInput = page.getByPlaceholder(/enter name/i);
    this.addButton = page.getByRole('button', { name: 'Add name', exact: true });
    this.bulkImportButton = page.getByRole('button', { name: /paste names/i });
    this.listSelector = page.getByRole('button', { name: /active list/i });
    this.listMenu = page.getByRole('menu');
    this.nameItems = page.getByTestId(/^name-item-/);
  }

  async addName(name: string) {
    await this.addNameInput.fill(name);
    await this.addButton.click();
  }

  async bulkImport(names: string[]) {
    await this.bulkImportButton.click();
    const textarea = this.page.getByRole('textbox', { name: /paste names/i });
    await textarea.fill(names.join('\n'));
    const importButton = this.page.getByRole('button', { name: /^add names$/i });
    await importButton.click();
  }

  async openActions(name: string) {
    await this.row(name)
      .getByRole('button', { name: /actions for/i })
      .click();
    return this.page.getByRole('menu');
  }

  async excludeName(name: string) {
    const menu = await this.openActions(name);
    await menu.getByRole('menuitem', { name: 'Exclude from spins' }).click();
  }

  async openAvailability(name: string) {
    const menu = await this.openActions(name);
    await menu.getByRole('menuitem', { name: 'Set availability' }).click();
    return this.page.getByRole('dialog', { name: new RegExp(`${name} availability`, 'i') });
  }

  row(name: string): Locator {
    return this.nameItems.filter({ hasText: name });
  }

  rowIcon(name: string, iconText: string) {
    return this.row(name).getByRole('img', { name: iconText });
  }

  async markUnavailableToday(name: string, iconText?: string) {
    const dialog = await this.openAvailability(name);
    if (iconText) await dialog.getByRole('button', { name: iconText, exact: true }).click();
    await dialog.getByRole('button', { name: /today only/i }).click();
  }

  async setUnavailability(name: string, from: string, until: string, iconText?: string) {
    const dialog = await this.openAvailability(name);
    if (iconText) await dialog.getByRole('button', { name: iconText, exact: true }).click();
    await this.pickDate(dialog.getByLabel('Unavailable from'), from);
    await this.pickDate(dialog.getByLabel('Unavailable until'), until);
    await dialog.getByRole('button', { name: /^save$/i }).click();
  }

  async markAvailable(name: string) {
    const dialog = await this.openAvailability(name);
    await dialog.getByRole('button', { name: /mark available/i }).click();
  }

  async clickVolunteer(name: string) {
    const menu = await this.openActions(name);
    await menu.getByRole('menuitem', { name: 'Volunteer' }).click();
  }

  // List management methods

  // List items call preventDefault on onSelect, so the dropdown stays open after
  // acting on one. Every list method opens and closes it explicitly instead.
  private async openListMenu() {
    if ((await this.listSelector.getAttribute('data-state')) !== 'open') {
      await this.listSelector.click();
    }
    await this.listMenu.waitFor({ state: 'visible' });
  }

  private async closeListMenu() {
    if (await this.listMenu.isVisible()) {
      await this.pressEscape();
      await this.listMenu.waitFor({ state: 'hidden' });
    }
  }

  private listItem(listName: string): Locator {
    return this.listMenu.getByRole('menuitem').filter({ hasText: listName });
  }

  async createList(name: string) {
    await this.openListMenu();
    await this.listMenu.getByRole('menuitem', { name: /create new list/i }).click();

    const dialog = this.page.getByRole('dialog');
    await dialog.getByLabel('List name').fill(name);
    await dialog.getByRole('button', { name: 'CREATE' }).click();
    await dialog.waitFor({ state: 'hidden' });
    await this.closeListMenu();
  }

  async switchToList(listName: string) {
    await this.openListMenu();
    // The first button in the row selects the list; edit and delete follow it
    await this.listItem(listName).locator('button').first().click();
    await this.closeListMenu();
  }

  // Assumes the list holds at least one name, which is the only case that
  // opens a confirmation. Deleting an empty list is immediate.
  async deleteList(listName: string) {
    await this.openListMenu();
    const item = this.listItem(listName);
    await item.hover();
    await item.getByRole('button', { name: `Delete ${listName}` }).click();

    const confirmDialog = this.page.getByRole('alertdialog');
    await confirmDialog.getByRole('button', { name: 'Delete' }).click();
    await confirmDialog.waitFor({ state: 'hidden' });
    await this.closeListMenu();
  }

  async renameList(oldName: string, newName: string) {
    await this.openListMenu();
    const item = this.listItem(oldName);
    await item.hover();
    await item.getByRole('button', { name: `Edit ${oldName}` }).click();

    // Edit mode swaps the menu item out for an input, so scope to the menu
    const input = this.listMenu.getByRole('textbox');
    await input.fill(newName);
    await input.press('Enter');
    await this.closeListMenu();
  }
}
