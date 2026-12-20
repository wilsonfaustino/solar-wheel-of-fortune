import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { vi } from 'vitest';
import { DEFAULT_NAMES } from '../../constants/defaults';
import type { NameList } from '../../types/name';
import { ListSelector } from './ListSelector';

const makeNames = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `n${index + 1}`,
    value: `Name ${index + 1}`,
    weight: 1,
    createdAt: new Date().toISOString(),
    lastSelectedAt: null,
    selectionCount: 0,
    isExcluded: false,
  }));

const mockLists: NameList[] = [
  {
    history: [],
    id: 'list-1',
    title: 'Class 1A',
    names: makeNames(2),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    history: [],
    id: 'list-2',
    title: 'Class 1B',
    names: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

const defaultProps = {
  lists: mockLists,
  activeListId: 'list-1',
  onSelectList: vi.fn(),
  onCreateList: vi.fn(),
  onDeleteList: vi.fn(),
  onRenameList: vi.fn(),
};

type User = ReturnType<typeof userEvent.setup>;

const openMenu = async (user: User) => {
  await user.click(screen.getByRole('button', { name: /active list/i }));
  await screen.findByRole('menu');
};

const renderOpen = async (props: Partial<ComponentProps<typeof ListSelector>> = {}) => {
  const user = userEvent.setup();
  render(<ListSelector {...defaultProps} {...props} />);
  await openMenu(user);
  return user;
};

describe('ListSelector', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('rendering', () => {
    it('should render the active list title in the trigger button', () => {
      render(<ListSelector {...defaultProps} />);

      expect(screen.getByRole('button', { name: /active list/i })).toHaveTextContent('Class 1A');
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    it('should render "No List" when activeListId is null', () => {
      render(<ListSelector {...defaultProps} activeListId={null} />);

      expect(screen.getByText('No List')).toBeInTheDocument();
    });

    it('should render "No List" when activeListId does not match any list', () => {
      render(<ListSelector {...defaultProps} activeListId="nonexistent-list" />);

      expect(screen.getByText('No List')).toBeInTheDocument();
    });

    it('should mark live room lists in the trigger and the menu, but not local lists', async () => {
      const lists = [{ ...mockLists[0], roomId: 'room-1' }, mockLists[1]];
      await renderOpen({ lists });

      expect(screen.getAllByText('LIVE')).toHaveLength(2);
    });

    it('should render all list titles', async () => {
      await renderOpen();

      expect(screen.getAllByText('Class 1A').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('Class 1B')).toBeInTheDocument();
    });

    it('should render name count for each list', async () => {
      await renderOpen();

      expect(screen.getByText('2 names')).toBeInTheDocument();
      expect(screen.getByText('0 names')).toBeInTheDocument();
    });

    it('should render a "Create new list" option', async () => {
      await renderOpen();

      expect(screen.getByText('Create new list')).toBeInTheDocument();
    });

    it('should not show edit/delete buttons for the active list', async () => {
      await renderOpen({ activeListId: 'list-1' });

      expect(screen.queryByRole('menuitem', { name: /edit class 1a/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('menuitem', { name: /delete class 1a/i })).not.toBeInTheDocument();
    });

    it('should show edit/delete buttons for non-active lists', async () => {
      await renderOpen({ activeListId: 'list-1' });

      expect(screen.getByRole('menuitem', { name: /edit class 1b/i })).toBeInTheDocument();
      expect(screen.getByRole('menuitem', { name: /delete class 1b/i })).toBeInTheDocument();
    });
  });

  describe('list selection', () => {
    it('should call onSelectList with the correct id when a non-active list button is clicked', async () => {
      const onSelectList = vi.fn();
      const user = await renderOpen({ onSelectList });

      // The list item button shows list title and name count as children
      const listItemButton = screen.getByText('Class 1B').closest('[role="menuitem"]');
      if (!listItemButton) throw new Error('List item button not found');
      await user.click(listItemButton);

      expect(onSelectList).toHaveBeenCalledWith('list-2');
    });
  });

  describe('create list', () => {
    const openCreateDialog = async (user: User) => {
      const createItem = screen.getByText('Create new list').closest('[role="menuitem"]');
      if (!createItem) throw new Error('Create new list menu item not found');
      await user.click(createItem);
    };

    it('should open the create dialog when "Create new list" is clicked', async () => {
      const onCreateList = vi.fn();
      const user = await renderOpen({ onCreateList });

      await openCreateDialog(user);

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByLabelText('List name')).toHaveValue('New List');
      expect(onCreateList).not.toHaveBeenCalled();
    });

    it('should call onCreateList with the trimmed title on submit', async () => {
      const onCreateList = vi.fn();
      const user = await renderOpen({ onCreateList });

      await openCreateDialog(user);

      const input = screen.getByLabelText('List name');
      await user.clear(input);
      await user.type(input, '  Team B  ');
      await user.click(screen.getByRole('button', { name: 'Create' }));

      expect(onCreateList).toHaveBeenCalledWith('Team B');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('should disable CREATE and ignore submit for a blank title', async () => {
      const onCreateList = vi.fn();
      const user = await renderOpen({ onCreateList });

      await openCreateDialog(user);

      const input = screen.getByLabelText('List name');
      await user.clear(input);

      expect(screen.getByRole('button', { name: 'Create' })).toBeDisabled();

      await user.type(input, '   ');
      await user.keyboard('{Enter}');

      expect(onCreateList).not.toHaveBeenCalled();
    });

    it('should close the create dialog on CANCEL without creating', async () => {
      const onCreateList = vi.fn();
      const user = await renderOpen({ onCreateList });

      await openCreateDialog(user);
      await user.click(screen.getByRole('button', { name: 'Cancel' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(onCreateList).not.toHaveBeenCalled();
    });
  });

  describe('delete list', () => {
    it('should call onDeleteList directly when the list is empty and is not the only list', async () => {
      const onDeleteList = vi.fn();
      // list-2 has 0 names and there are 2 lists total
      const user = await renderOpen({ onDeleteList });

      const deleteButton = screen.getByRole('menuitem', { name: /delete class 1b/i });
      await user.click(deleteButton);

      expect(onDeleteList).toHaveBeenCalledWith('list-2');
    });

    it('should disable the delete button when only one list exists', async () => {
      const singleList = [mockLists[0]];
      // activeListId=null so delete button is rendered for the single list
      await renderOpen({ lists: singleList, activeListId: null });

      const deleteButton = screen.getByRole('menuitem', { name: /delete class 1a/i });
      expect(deleteButton).toHaveAttribute('aria-disabled', 'true');
    });

    it('should show confirmation dialog when deleting a list holding a single name', async () => {
      const onDeleteList = vi.fn();
      const listWithOneName: NameList = {
        history: [],
        id: 'list-2',
        title: 'Class 1B',
        names: makeNames(1),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const listsWithNames = [mockLists[0], listWithOneName];
      const user = await renderOpen({ lists: listsWithNames, onDeleteList });

      const deleteButton = screen.getByRole('menuitem', { name: /delete class 1b/i });
      await user.click(deleteButton);

      expect(onDeleteList).not.toHaveBeenCalled();
      expect(screen.getByText('Delete List?')).toBeInTheDocument();
      expect(
        screen.getByText('Delete "Class 1B" and its 1 name? This action cannot be undone.')
      ).toBeInTheDocument();
    });

    it('should pluralize the name count in the confirmation copy', async () => {
      const listWithNames: NameList = {
        history: [],
        id: 'list-2',
        title: 'Class 1B',
        names: makeNames(3),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const user = await renderOpen({ lists: [mockLists[0], listWithNames] });

      await user.click(screen.getByRole('menuitem', { name: /delete class 1b/i }));

      expect(
        screen.getByText('Delete "Class 1B" and its 3 names? This action cannot be undone.')
      ).toBeInTheDocument();
    });

    it('should call onDeleteList when confirming deletion of a list with names', async () => {
      const onDeleteList = vi.fn();
      const listWithManyNames: NameList = {
        history: [],
        id: 'list-2',
        title: 'Class 1B',
        names: makeNames(6),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const listsWithManyNames = [mockLists[0], listWithManyNames];
      const user = await renderOpen({ lists: listsWithManyNames, onDeleteList });

      const deleteButton = screen.getByRole('menuitem', { name: /delete class 1b/i });
      await user.click(deleteButton);

      // Confirm the deletion via the dialog
      const confirmButton = screen.getByRole('button', { name: /^delete$/i });
      await user.click(confirmButton);

      expect(onDeleteList).toHaveBeenCalledWith('list-2');
    });

    it('should close the confirmation dialog when cancelled', async () => {
      const listWithManyNames: NameList = {
        history: [],
        id: 'list-2',
        title: 'Class 1B',
        names: makeNames(6),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      const listsWithManyNames = [mockLists[0], listWithManyNames];
      const user = await renderOpen({ lists: listsWithManyNames });

      const deleteButton = screen.getByRole('menuitem', { name: /delete class 1b/i });
      await user.click(deleteButton);

      expect(screen.getByText('Delete List?')).toBeInTheDocument();

      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      await user.click(cancelButton);

      expect(screen.queryByText('Delete List?')).not.toBeInTheDocument();
    });
  });

  describe('rename list (edit mode)', () => {
    it('should show a text input when the edit button is clicked', async () => {
      const user = await renderOpen();

      const editButton = screen.getByRole('menuitem', { name: /edit class 1b/i });
      await user.click(editButton);

      const input = screen.getByRole('textbox');
      expect(input).toBeInTheDocument();
      expect(input).toHaveValue('Class 1B');
    });

    it('should call onRenameList and exit edit mode when Enter is pressed', async () => {
      const onRenameList = vi.fn();
      const user = await renderOpen({ onRenameList });

      const editButton = screen.getByRole('menuitem', { name: /edit class 1b/i });
      await user.click(editButton);

      const input = screen.getByRole('textbox');
      await user.clear(input);
      await user.type(input, 'New Name');
      await user.keyboard('{Enter}');

      expect(onRenameList).toHaveBeenCalledWith('list-2', 'New Name');
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    });

    it('should exit edit mode without calling onRenameList when Escape is pressed', async () => {
      const onRenameList = vi.fn();
      const user = await renderOpen({ onRenameList });

      const editButton = screen.getByRole('menuitem', { name: /edit class 1b/i });
      await user.click(editButton);

      const input = screen.getByRole('textbox');
      expect(input).toBeInTheDocument();

      // Use fireEvent.keyDown directly on the input to trigger the onKeyDown handler
      // without triggering the onBlur handler (which would call onRenameList)
      fireEvent.keyDown(input, { key: 'Escape' });

      expect(onRenameList).not.toHaveBeenCalled();
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    });

    it('should call onRenameList and exit edit mode on input blur', async () => {
      const onRenameList = vi.fn();
      const user = await renderOpen({ onRenameList });

      const editButton = screen.getByRole('menuitem', { name: /edit class 1b/i });
      await user.click(editButton);

      const input = screen.getByRole('textbox');
      await user.clear(input);
      await user.type(input, 'Blurred Name');
      fireEvent.blur(input);

      expect(onRenameList).toHaveBeenCalledWith('list-2', 'Blurred Name');
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    });

    it('should save the rename and leave edit mode when clicking outside the menu', async () => {
      const onRenameList = vi.fn();
      const user = await renderOpen({ onRenameList });
      await user.click(screen.getByRole('menuitem', { name: /edit class 1b/i }));
      const input = screen.getByRole('textbox');
      await user.clear(input);
      await user.type(input, 'Outside Name');

      // The open menu blocks pointer events on the page, so skip that check to click outside it
      await userEvent.setup({ pointerEventsCheck: 0 }).click(document.body);

      expect(onRenameList).toHaveBeenCalledWith('list-2', 'Outside Name');
      expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      await openMenu(user);
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    });

    it('should cancel the rename and leave edit mode when Escape closes the menu', async () => {
      const onRenameList = vi.fn();
      const user = await renderOpen({ onRenameList });
      await user.click(screen.getByRole('menuitem', { name: /edit class 1b/i }));
      await user.type(screen.getByRole('textbox'), ' draft');

      await user.keyboard('{Escape}');

      expect(onRenameList).not.toHaveBeenCalled();
      await openMenu(user);
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    });
  });

  describe('keyboard', () => {
    it('should select a list with the arrow keys and Enter', async () => {
      const onSelectList = vi.fn();
      const user = await renderOpen({ onSelectList });

      // Rows read in order: Class 1A, Class 1B, Edit Class 1B, Delete Class 1B
      await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');

      expect(onSelectList).toHaveBeenCalledWith('list-2');
    });

    it('should reach rename and delete for a list from the keyboard', async () => {
      const onDeleteList = vi.fn();
      const user = await renderOpen({ onDeleteList });

      await user.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{Enter}');

      expect(onDeleteList).toHaveBeenCalledWith('list-2');
    });

    it('should focus the rename input and keep typed letters out of the menu typeahead', async () => {
      const onRenameList = vi.fn();
      const user = await renderOpen({ onRenameList });

      await user.click(screen.getByRole('menuitem', { name: /edit class 1b/i }));
      const input = screen.getByRole('textbox', { name: 'Rename Class 1B' });
      expect(input).toHaveFocus();

      await user.keyboard('{Control>}a{/Control}Cats{Enter}');

      expect(onRenameList).toHaveBeenCalledWith('list-2', 'Cats');
    });
  });

  describe('sample list', () => {
    const sampleList: NameList = {
      ...mockLists[0],
      names: DEFAULT_NAMES.map((value, index) => ({ ...makeNames(1)[0], id: `s${index}`, value })),
    };

    it('should mark the seeded demo names as a sample', () => {
      render(<ListSelector {...defaultProps} lists={[sampleList, mockLists[1]]} />);

      expect(screen.getByText('SAMPLE')).toBeInTheDocument();
      expect(screen.getByText(/sample names/i)).toBeInTheDocument();
    });

    it('should not mark a list once its names differ from the demo names', () => {
      render(<ListSelector {...defaultProps} />);

      expect(screen.queryByText('SAMPLE')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /create your own wheel/i })).toBeNull();
    });

    it('should open the create list flow from "Create your own wheel"', async () => {
      const onCreateList = vi.fn();
      const user = userEvent.setup();
      render(
        <ListSelector
          {...defaultProps}
          lists={[sampleList, mockLists[1]]}
          onCreateList={onCreateList}
        />
      );

      await user.click(screen.getByRole('button', { name: /create your own wheel/i }));
      const input = screen.getByLabelText('List name');
      expect(input).toHaveValue('');
      await user.type(input, 'My class');
      await user.click(screen.getByRole('button', { name: 'Create' }));

      expect(onCreateList).toHaveBeenCalledWith('My class');
    });
  });
});
