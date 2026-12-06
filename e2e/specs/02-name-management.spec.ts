import { expect, test } from '../fixtures/localStorage.fixture';

test.describe('Name Management', () => {
  test('should add single name via form', async ({ sidebarPage, wheelPage }) => {
    // Get initial name count (default list has 12 names)
    await expect(sidebarPage.nameItems).toHaveCount(12);

    // Add new name
    await sidebarPage.addName('Alice');

    // Verify name was added
    await expect(sidebarPage.nameItems).toHaveCount(13);

    // Verify name appears in list
    const nameItem = sidebarPage.row('Alice');
    await expect(nameItem).toBeVisible();

    // Verify name appears on wheel
    await wheelPage.verifyNamesDisplayed(13);
  });

  test('should bulk import multiple names', async ({ sidebarPage, wheelPage }) => {
    // Initial count: 12 names
    await expect(sidebarPage.nameItems).toHaveCount(12);

    // Bulk import 3 names
    const newNames = ['Charlie', 'David', 'Eve'];
    await sidebarPage.bulkImport(newNames);

    // Verify all names were added (12 + 3 = 15)
    await expect(sidebarPage.nameItems).toHaveCount(15);

    // Verify each name appears in list
    for (const name of newNames) {
      const nameItem = sidebarPage.row(name);
      await expect(nameItem).toBeVisible();
    }

    // Verify wheel has 15 names
    await wheelPage.verifyNamesDisplayed(15);
  });
});
