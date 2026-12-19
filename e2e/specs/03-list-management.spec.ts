import { expect, test } from '../fixtures/localStorage.fixture';

test.describe('List Management', () => {
  test('should create new list via create dialog', async ({ sidebarPage }) => {
    // Create new list
    await sidebarPage.createList('Work');

    // Verify list appears in selector
    await expect(sidebarPage.listSelector).toContainText('Work');
  });

  test('should switch between lists', async ({ sidebarPage }) => {
    // Create second list
    await sidebarPage.createList('Work');
    await sidebarPage.addName('Bob');

    // Switch to Default List
    await sidebarPage.switchToList('Default List');

    // Verify Bob not visible in Default List
    const bobItem = sidebarPage.row('Bob');
    await expect(bobItem).not.toBeVisible();

    // Switch back to Work
    await sidebarPage.switchToList('Work');

    // Verify Bob visible again
    await expect(bobItem).toBeVisible();
  });

  test('should delete list with confirmation', async ({ sidebarPage }) => {
    // A list with names asks for confirmation before it is deleted
    await sidebarPage.createList('Temp List');
    await sidebarPage.addName('Alice');

    // Switch to Default List (must be inactive to delete)
    await sidebarPage.switchToList('Default List');

    // Delete Temp List
    await sidebarPage.deleteList('Temp List');

    await sidebarPage.listSelector.click();
    await expect(sidebarPage.listMenu).toContainText('Default List');
    await expect(sidebarPage.listMenu).not.toContainText('Temp List');
  });

  test('should rename list inline', async ({ sidebarPage }) => {
    // Create new list
    await sidebarPage.createList('Old Name');

    // Switch to Default List (must be inactive to rename)
    await sidebarPage.switchToList('Default List');

    // Rename Old Name list
    await sidebarPage.renameList('Old Name', 'New Name');

    // Switch to New Name list to verify it was renamed
    await sidebarPage.switchToList('New Name');

    // Verify list name updated
    await expect(sidebarPage.listSelector).toContainText('New Name');
  });
});
