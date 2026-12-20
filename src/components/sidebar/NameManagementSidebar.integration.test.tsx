import { act, cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useNameStore } from '@/stores/useNameStore';
import { clearPersistedState, renderWithStore } from '@/test/integration-helpers';
import { sampleNames } from '@/test/test-data';
import { NameManagementSidebar } from './NameManagementSidebar';

describe('NameManagementSidebar Integration Tests', () => {
  beforeEach(() => {
    clearPersistedState();
  });

  afterEach(() => {
    cleanup();
    clearPersistedState();
  });

  async function openTab(tab: string) {
    await userEvent.click(screen.getByLabelText(`${tab} tab`));
    await act(() => vi.dynamicImportSettled());
  }

  it('shows a volunteer pick in history and keeps the name when returning', async () => {
    useNameStore.getState().addName('Dana');
    renderWithStore(<NameManagementSidebar />);
    await userEvent.click(screen.getByRole('button', { name: 'Actions for DANA' }));
    await userEvent.click(await screen.findByRole('menuitem', { name: /volunteer/i }));
    await openTab('History');
    expect(await screen.findByText('VOLUNTEER')).toBeInTheDocument();
    await openTab('Names');
    expect(screen.getByText('DANA')).toBeInTheDocument();
  });

  it('loads the theme switcher and wheel settings together', async () => {
    renderWithStore(<NameManagementSidebar />);
    await openTab('Settings');
    expect(await screen.findByText('THEME')).toBeInTheDocument();
    expect(screen.getByText('WHEEL BEHAVIOR')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Project on');
  });

  it('keeps list options collapsed until the user opens them', async () => {
    renderWithStore(<NameManagementSidebar />);
    const toggle = screen.getByRole('button', { name: 'List options' });

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('button', { name: 'Clear counts' })).not.toBeInTheDocument();

    await userEvent.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: 'Clear counts' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reset round' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /export list/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /import file/i })).toBeInTheDocument();
  });

  it('loads both calendar editors from the cycles tab', async () => {
    renderWithStore(<NameManagementSidebar />);
    await openTab('Cycles');
    expect(await screen.findByLabelText('Cycle name')).toBeInTheDocument();
    expect(screen.getByLabelText('Event name')).toBeInTheDocument();
  });

  describe('Full Name Management Flow', () => {
    it('should add, edit, and delete a name with store sync', async () => {
      renderWithStore(<NameManagementSidebar />);
      const user = userEvent.setup();

      // Wait for component to be ready
      await waitFor(() => {
        expect(screen.getByLabelText('Names tab')).toBeInTheDocument();
      });

      // Step 1: Add name via AddNameForm
      const input = screen.getByPlaceholderText(/enter name/i);
      await user.type(input, 'Test User');
      await user.click(screen.getByRole('button', { name: /add/i }));

      // Verify name added to store and UI
      await waitFor(() => {
        const state = useNameStore.getState();
        const activeList = state.lists.find((l) => l.id === state.activeListId);
        expect(activeList?.names.some((n) => n.value === 'TEST USER')).toBe(true);
      });
      expect(screen.getByText(/test user/i)).toBeInTheDocument();

      // Step 2: Edit name inline via NameListItem
      const nameElement = screen.getByText(/test user/i);
      await user.dblClick(nameElement); // Enter edit mode

      const editInput = screen.getByDisplayValue(/test user/i);
      await user.clear(editInput);
      await user.type(editInput, 'Updated User');
      await user.keyboard('{Enter}');

      // Verify name updated in store and UI
      await waitFor(() => {
        const state = useNameStore.getState();
        const activeList = state.lists.find((l) => l.id === state.activeListId);
        expect(activeList?.names.some((n) => n.value === 'UPDATED USER')).toBe(true);
        expect(activeList?.names.some((n) => n.value === 'TEST USER')).toBe(false);
      });
      expect(screen.getByText(/updated user/i)).toBeInTheDocument();

      // Step 3: Delete name (no confirmation dialog for single name delete)
      await user.click(screen.getByRole('button', { name: 'Actions for UPDATED USER' }));
      await user.click(await screen.findByRole('menuitem', { name: /delete/i }));

      // Verify name deleted from store and UI
      await waitFor(() => {
        const state = useNameStore.getState();
        const activeList = state.lists.find((l) => l.id === state.activeListId);
        expect(activeList?.names.some((n) => n.value === 'UPDATED USER')).toBe(false);
      });
      expect(screen.queryByText(/updated user/i)).not.toBeInTheDocument();
    });
  });

  describe('Multi-List Operations Flow', () => {
    it('should create, switch, and delete lists with proper isolation', async () => {
      renderWithStore(<NameManagementSidebar />);
      const user = userEvent.setup();

      // Step 1: Open ListSelector dropdown
      const listSelectorButton = screen.getByRole('button', { name: /default list/i });
      await user.click(listSelectorButton);

      // Verify DropdownMenu opened
      await waitFor(() => {
        expect(screen.getByRole('menu')).toBeInTheDocument();
      });

      // Step 2: Create new list via the create dialog
      const createButton = screen.getByRole('menuitem', { name: /create new list/i });
      await user.click(createButton);

      const listNameInput = await screen.findByLabelText('List name');
      await user.clear(listNameInput);
      await user.type(listNameInput, 'Team B');
      await user.click(screen.getByRole('button', { name: 'Create' }));

      // Verify new list created and active
      await waitFor(() => {
        const state = useNameStore.getState();
        expect(state.lists).toHaveLength(2);
        expect(state.lists.some((l) => l.title === 'Team B')).toBe(true);
        const activeList = state.lists.find((l) => l.id === state.activeListId);
        expect(activeList?.title).toBe('Team B');
      });

      // Step 3: Add names to Team B
      const input = screen.getByPlaceholderText(/enter name/i);
      await user.type(input, 'Frank');
      await user.click(screen.getByRole('button', { name: /add/i }));

      await user.type(input, 'Grace');
      await user.click(screen.getByRole('button', { name: /add/i }));

      // Verify names added to Team B only
      await waitFor(() => {
        const state = useNameStore.getState();
        const teamB = state.lists.find((l) => l.title === 'Team B');
        expect(teamB?.names).toHaveLength(2);
        expect(teamB?.names.some((n) => n.value === 'FRANK')).toBe(true);
        expect(teamB?.names.some((n) => n.value === 'GRACE')).toBe(true);
      });

      // Step 4: Switch back to default list
      await user.click(screen.getByRole('button', { name: /active list team b/i }));
      const menu = await screen.findByRole('menu');
      await user.click(within(menu).getByRole('menuitem', { name: /^default list \d+ names?$/i }));

      // Verify list switched and names isolated
      await waitFor(() => {
        const state = useNameStore.getState();
        const activeList = state.lists.find((l) => l.id === state.activeListId);
        expect(activeList?.title).toBe('Default List');
        expect(activeList?.names.some((n) => n.value === 'FRANK')).toBe(false);
      });

      // Step 5: Delete Team B (only inactive lists expose the delete action)
      await user.click(await screen.findByLabelText('Delete Team B'));

      // Team B holds names, so deletion goes through the confirmation dialog
      await user.click(await screen.findByRole('button', { name: /^delete$/i }));

      await waitFor(() => {
        const state = useNameStore.getState();
        expect(state.lists).toHaveLength(1);
        expect(state.lists.some((l) => l.title === 'Team B')).toBe(false);
        const activeList = state.lists.find((l) => l.id === state.activeListId);
        expect(activeList?.title).toBe('Default List');
      });
    });
  });

  describe('Name Exclusion Flow', () => {
    it('should exclude name, verify not selectable, then re-include', async () => {
      // Pre-populate store with 3 names
      useNameStore.setState({
        lists: [
          {
            history: [],
            id: 'default',
            title: 'Default List',
            names: sampleNames.slice(0, 3), // Alice, Bob, Charlie
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
        activeListId: 'default',
      });

      renderWithStore(<NameManagementSidebar />);
      const user = userEvent.setup();

      // Step 1: Exclude Bob (second name, index 1)
      await user.click(screen.getByRole('button', { name: 'Actions for Bob' }));
      await user.click(await screen.findByRole('menuitem', { name: /exclude from spins/i }));

      // Verify Bob excluded in store
      await waitFor(() => {
        const state = useNameStore.getState();
        const activeList = state.lists.find((l) => l.id === state.activeListId);
        const bob = activeList?.names.find((n) => n.value === 'Bob');
        expect(bob?.isExcluded).toBe(true);
      });

      // Verify visual feedback (opacity change on name item)
      const bobRow = screen.getByTestId('name-item-2');
      expect(bobRow).toHaveClass('opacity-50');

      // Step 2: Verify Bob not selectable
      const selectableNames = useNameStore
        .getState()
        .lists.find((l) => l.id === 'default')
        ?.names.filter((n) => !n.isExcluded);

      expect(selectableNames).toHaveLength(2); // Alice, Charlie (Bob excluded)
      expect(selectableNames?.some((n) => n.value === 'Bob')).toBe(false);

      // Step 3: Re-include Bob
      await user.click(screen.getByRole('button', { name: 'Actions for Bob' }));
      await user.click(await screen.findByRole('menuitem', { name: /include in spins/i }));

      // Verify Bob re-included in store
      await waitFor(() => {
        const state = useNameStore.getState();
        const activeList = state.lists.find((l) => l.id === state.activeListId);
        const bob = activeList?.names.find((n) => n.value === 'Bob');
        expect(bob?.isExcluded).toBe(false);
      });

      // Verify Bob now selectable
      const updatedSelectableNames = useNameStore
        .getState()
        .lists.find((l) => l.id === 'default')
        ?.names.filter((n) => !n.isExcluded);

      expect(updatedSelectableNames).toHaveLength(3); // All 3 names
      expect(updatedSelectableNames?.some((n) => n.value === 'Bob')).toBe(true);
    });
  });

  describe('Paste Names Flow', () => {
    it('should open modal, paste names, add them, and close with Escape', async () => {
      renderWithStore(<NameManagementSidebar />);
      const user = userEvent.setup();

      // Step 1: Open bulk import modal
      const bulkImportButton = screen.getByRole('button', { name: 'Paste names' });
      await user.click(bulkImportButton);

      // Verify Radix Dialog opened
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });
      expect(screen.getByRole('textbox', { name: 'Paste names' })).toBeInTheDocument();

      // Step 2: Paste names in textarea
      const textarea = screen.getByRole('textbox', { name: 'Paste names' });
      await user.type(textarea, 'Frank\nGrace\nHeidi');

      // Step 3: Submit form
      await user.click(screen.getByRole('button', { name: 'Add names' }));

      // Verify names added to store
      await waitFor(() => {
        const state = useNameStore.getState();
        const activeList = state.lists.find((l) => l.id === state.activeListId);
        expect(activeList?.names.some((n) => n.value === 'FRANK')).toBe(true);
        expect(activeList?.names.some((n) => n.value === 'GRACE')).toBe(true);
        expect(activeList?.names.some((n) => n.value === 'HEIDI')).toBe(true);
      });

      // Verify modal closed after import
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });

      // Step 4: Open modal again and close with Escape
      await user.click(bulkImportButton);
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
      });
      await user.keyboard('{Escape}');

      // Verify modal closed (Radix Dialog handles Escape)
      await waitFor(() => {
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });
  });
});
