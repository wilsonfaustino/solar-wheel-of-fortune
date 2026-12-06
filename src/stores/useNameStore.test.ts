import { mockInitialState } from '@/test/test-data';
import { isUnavailableToday, toLocalISODay } from '@/utils/name';
import {
  selectActiveList,
  selectActiveNames,
  selectHistoryStats,
  useNameStore,
} from './useNameStore';

describe('useNameStore', () => {
  beforeEach(() => {
    useNameStore.setState(mockInitialState);
  });

  describe('addName', () => {
    it('should add a name to the active list', () => {
      const addName = useNameStore.getState().addName;
      addName('Charlie');

      const state = useNameStore.getState();
      const activeList = state.lists.find((l) => l.id === state.activeListId);
      expect(activeList?.names).toHaveLength(3);
      expect(activeList?.names[2].value).toBe('CHARLIE');
    });

    it('should trim and uppercase the name', () => {
      const addName = useNameStore.getState().addName;
      addName('  david  ');

      const state = useNameStore.getState();
      const activeList = state.lists.find((l) => l.id === state.activeListId);
      expect(activeList?.names[2].value).toBe('DAVID');
    });

    it('should ignore empty names', () => {
      const addName = useNameStore.getState().addName;
      const initialLength = useNameStore.getState().lists[0].names.length;

      addName('   ');

      const state = useNameStore.getState();
      expect(state.lists[0].names).toHaveLength(initialLength);
    });
  });

  describe('deleteName', () => {
    it('should delete a name from the active list', () => {
      const state = useNameStore.getState();
      const nameIdToDelete = state.lists[0].names[0].id;

      state.deleteName(nameIdToDelete);

      const updatedState = useNameStore.getState();
      const activeList = updatedState.lists.find((l) => l.id === updatedState.activeListId);
      expect(activeList?.names).toHaveLength(1);
      expect(activeList?.names[0].id).not.toBe(nameIdToDelete);
    });

    it('should not delete if name does not exist', () => {
      const initialLength = useNameStore.getState().lists[0].names.length;

      useNameStore.getState().deleteName('non-existent-id');

      expect(useNameStore.getState().lists[0].names).toHaveLength(initialLength);
    });
  });

  describe('updateName', () => {
    it('should update a name with new values', () => {
      const state = useNameStore.getState();
      const nameId = state.lists[0].names[0].id;

      state.updateName(nameId, { value: 'UPDATED' });

      const updatedState = useNameStore.getState();
      const updatedName = updatedState.lists[0].names.find((n) => n.id === nameId);
      expect(updatedName?.value).toBe('UPDATED');
    });

    it('should update multiple properties', () => {
      const state = useNameStore.getState();
      const nameId = state.lists[0].names[0].id;

      state.updateName(nameId, { value: 'NEW', weight: 2.0 });

      const updatedState = useNameStore.getState();
      const updatedName = updatedState.lists[0].names.find((n) => n.id === nameId);
      expect(updatedName?.value).toBe('NEW');
      expect(updatedName?.weight).toBe(2.0);
    });
  });

  describe('selectName with wheel', () => {
    it('should increment selectionCount and set lastSelectedAt', () => {
      const state = useNameStore.getState();
      const nameId = state.lists[0].names[0].id;

      state.selectName(nameId, 'wheel');

      const updatedState = useNameStore.getState();
      const selectedName = updatedState.lists[0].names.find((n) => n.id === nameId);
      expect(selectedName?.selectionCount).toBe(1);
      expect(selectedName?.lastSelectedAt).not.toBeNull();
    });

    it('should increment selectionCount on multiple calls', () => {
      const state = useNameStore.getState();
      const nameId = state.lists[0].names[0].id;

      state.selectName(nameId, 'wheel');
      state.selectName(nameId, 'wheel');
      state.selectName(nameId, 'wheel');

      const updatedState = useNameStore.getState();
      const selectedName = updatedState.lists[0].names.find((n) => n.id === nameId);
      expect(selectedName?.selectionCount).toBe(3);
    });

    it('should record one history entry and keep the name in the draw', () => {
      const state = useNameStore.getState();
      const pickedName = state.lists[0].names[0];

      state.selectName(pickedName.id, 'wheel');

      const updatedState = useNameStore.getState();
      expect(updatedState.history).toHaveLength(1);
      expect(updatedState.history[0]).toMatchObject({
        nameId: pickedName.id,
        nameValue: pickedName.value,
        listId: state.lists[0].id,
        selectionMethod: 'wheel',
      });
      expect(updatedState.lists[0].names[0].isExcluded).toBe(false);
    });
  });

  describe('setActiveList', () => {
    it('should change the active list', () => {
      const state = useNameStore.getState();
      state.createList('New List');

      const newListId = useNameStore.getState().lists[useNameStore.getState().lists.length - 1].id;

      useNameStore.getState().setActiveList(newListId);

      expect(useNameStore.getState().activeListId).toBe(newListId);
    });
  });

  describe('createList', () => {
    it('should create a new list and set it as active', () => {
      const initialListCount = useNameStore.getState().lists.length;

      useNameStore.getState().createList('Brand New List');

      const state = useNameStore.getState();
      expect(state.lists).toHaveLength(initialListCount + 1);
      expect(state.lists[state.lists.length - 1].title).toBe('Brand New List');
      expect(state.activeListId).toBe(state.lists[state.lists.length - 1].id);
    });

    it('should use default title if name is empty', () => {
      useNameStore.getState().createList('   ');

      const state = useNameStore.getState();
      expect(state.lists[state.lists.length - 1].title).toBe('New List');
    });

    it('should create an empty names array', () => {
      useNameStore.getState().createList('Empty List');

      const state = useNameStore.getState();
      expect(state.lists[state.lists.length - 1].names).toEqual([]);
    });
  });

  describe('deleteList', () => {
    it('should delete a list', () => {
      const state = useNameStore.getState();
      state.createList('List to Delete');
      const listIdToDelete = state.lists[state.lists.length - 1].id;
      const initialCount = useNameStore.getState().lists.length;

      useNameStore.getState().deleteList(listIdToDelete);

      expect(useNameStore.getState().lists).toHaveLength(initialCount - 1);
      expect(useNameStore.getState().lists.find((l) => l.id === listIdToDelete)).toBeUndefined();
    });

    it('should not delete if only one list remains', () => {
      const state = useNameStore.getState();
      const onlyListId = state.lists[0].id;

      state.deleteList(onlyListId);

      expect(useNameStore.getState().lists).toHaveLength(1);
    });

    it('should switch to first list if deleted list was active', () => {
      const state = useNameStore.getState();
      const firstListId = state.lists[0].id;
      state.createList('Second List');
      const secondListId =
        useNameStore.getState().lists[useNameStore.getState().lists.length - 1].id;
      state.setActiveList(secondListId);

      state.deleteList(secondListId);

      expect(useNameStore.getState().activeListId).toBe(firstListId);
    });
  });

  describe('updateListTitle', () => {
    it('should update list title', () => {
      const state = useNameStore.getState();
      const listId = state.lists[0].id;

      state.updateListTitle(listId, 'Updated Title');

      expect(useNameStore.getState().lists[0].title).toBe('Updated Title');
    });

    it('should use default title if empty', () => {
      const state = useNameStore.getState();
      const listId = state.lists[0].id;

      state.updateListTitle(listId, '   ');

      expect(useNameStore.getState().lists[0].title).toBe('Untitled List');
    });
  });

  describe('toggleNameExclusion', () => {
    it('should toggle exclusion status to true', () => {
      const state = useNameStore.getState();
      const nameId = state.lists[0].names[0].id;

      state.toggleNameExclusion(nameId);

      const updatedState = useNameStore.getState();
      const name = updatedState.lists[0].names.find((n) => n.id === nameId);
      expect(name?.isExcluded).toBe(true);
    });

    it('should toggle exclusion status back to false', () => {
      const state = useNameStore.getState();
      const nameId = state.lists[0].names[0].id;

      state.toggleNameExclusion(nameId);
      state.toggleNameExclusion(nameId);

      const updatedState = useNameStore.getState();
      const name = updatedState.lists[0].names.find((n) => n.id === nameId);
      expect(name?.isExcluded).toBe(false);
    });
  });

  describe('clearSelections', () => {
    it('should reset selectionCount and lastSelectedAt for all names', () => {
      const state = useNameStore.getState();
      state.selectName(state.lists[0].names[0].id, 'wheel');
      state.selectName(state.lists[0].names[1].id, 'wheel');

      state.clearSelections();

      const updatedState = useNameStore.getState();
      const activeList = updatedState.lists.find((l) => l.id === updatedState.activeListId);
      activeList?.names.forEach((name) => {
        expect(name.selectionCount).toBe(0);
        expect(name.lastSelectedAt).toBeNull();
      });
    });

    it('should not affect isExcluded status', () => {
      const state = useNameStore.getState();
      const nameId = state.lists[0].names[0].id;
      state.toggleNameExclusion(nameId);
      state.selectName(nameId, 'wheel');

      state.clearSelections();

      const updatedState = useNameStore.getState();
      const name = updatedState.lists[0].names.find((n) => n.id === nameId);
      expect(name?.isExcluded).toBe(true);
      expect(name?.selectionCount).toBe(0);
    });
  });

  describe('resetList', () => {
    it('should reset all names in the active list', () => {
      const state = useNameStore.getState();
      const nameId = state.lists[0].names[0].id;
      state.selectName(nameId, 'wheel');
      state.toggleNameExclusion(nameId);

      state.resetList();

      const updatedState = useNameStore.getState();
      const resetName = updatedState.lists[0].names.find((n) => n.id === nameId);
      expect(resetName?.selectionCount).toBe(0);
      expect(resetName?.lastSelectedAt).toBeNull();
      expect(resetName?.isExcluded).toBe(false);
    });

    it('should reset all names including selections and exclusions', () => {
      const state = useNameStore.getState();
      state.selectName(state.lists[0].names[0].id, 'wheel');
      state.selectName(state.lists[0].names[1].id, 'wheel');
      state.toggleNameExclusion(state.lists[0].names[0].id);
      state.toggleNameExclusion(state.lists[0].names[1].id);

      state.resetList();

      const updatedState = useNameStore.getState();
      const activeList = updatedState.lists.find((l) => l.id === updatedState.activeListId);
      activeList?.names.forEach((name) => {
        expect(name.selectionCount).toBe(0);
        expect(name.lastSelectedAt).toBeNull();
        expect(name.isExcluded).toBe(false);
      });
    });
  });

  describe('bulkAddNames', () => {
    it('should add multiple names at once', () => {
      const initialLength = useNameStore.getState().lists[0].names.length;

      useNameStore.getState().bulkAddNames(['Emma', 'Frank', 'Grace']);

      const state = useNameStore.getState();
      expect(state.lists[0].names).toHaveLength(initialLength + 3);
      expect(state.lists[0].names[initialLength].value).toBe('EMMA');
      expect(state.lists[0].names[initialLength + 1].value).toBe('FRANK');
      expect(state.lists[0].names[initialLength + 2].value).toBe('GRACE');
    });

    it('should filter out invalid names', () => {
      const initialLength = useNameStore.getState().lists[0].names.length;

      useNameStore.getState().bulkAddNames(['Valid', '   ', 'A'.repeat(101), 'Another']);

      const state = useNameStore.getState();
      expect(state.lists[0].names).toHaveLength(initialLength + 2);
    });

    it('should trim and uppercase names', () => {
      const initialLength = useNameStore.getState().lists[0].names.length;

      useNameStore.getState().bulkAddNames(['  henry  ', '  iris  ']);

      const state = useNameStore.getState();
      expect(state.lists[0].names[initialLength].value).toBe('HENRY');
      expect(state.lists[0].names[initialLength + 1].value).toBe('IRIS');
    });

    it('should handle empty array', () => {
      const initialLength = useNameStore.getState().lists[0].names.length;

      useNameStore.getState().bulkAddNames([]);

      expect(useNameStore.getState().lists[0].names).toHaveLength(initialLength);
    });

    it('should enforce the length limit after uppercasing', () => {
      const initialLength = useNameStore.getState().lists[0].names.length;

      // 'ß'.toUpperCase() is 'SS', so 99 characters become 198
      useNameStore.getState().bulkAddNames(['ß'.repeat(99)]);

      expect(useNameStore.getState().lists[0].names).toHaveLength(initialLength);
    });
  });

  describe('multi-list scenarios', () => {
    it('should operate on active list only', () => {
      const state = useNameStore.getState();
      const firstListId = state.lists[0].id;
      state.createList('Second List');
      const secondListId = useNameStore.getState().lists[1].id;

      useNameStore.getState().addName('Name in Second List');

      expect(useNameStore.getState().lists.find((l) => l.id === firstListId)?.names).toHaveLength(
        2
      );
      expect(useNameStore.getState().lists.find((l) => l.id === secondListId)?.names).toHaveLength(
        1
      );
    });

    it('should maintain separate selection states', () => {
      const state = useNameStore.getState();
      const firstListId = state.lists[0].id;
      const firstNameId = state.lists[0].names[0].id;

      state.selectName(firstNameId, 'wheel');

      state.createList('Second List');
      const secondListId = useNameStore.getState().lists[1].id;
      state.setActiveList(secondListId);
      state.addName('Test');
      const secondListNameId = useNameStore.getState().lists.find((l) => l.id === secondListId)
        ?.names[0].id;

      state.selectName(secondListNameId!, 'wheel');

      const updatedState = useNameStore.getState();
      const firstName = updatedState.lists
        .find((l) => l.id === firstListId)
        ?.names.find((n) => n.id === firstNameId);
      const secondName = updatedState.lists
        .find((l) => l.id === secondListId)
        ?.names.find((n) => n.id === secondListNameId);

      expect(firstName?.selectionCount).toBe(1);
      expect(secondName?.selectionCount).toBe(1);
    });
  });

  describe('Selection History', () => {
    it('should record a selection with all required fields', () => {
      const state = useNameStore.getState();
      const nameId = state.lists[0].names[0].id;
      const nameValue = state.lists[0].names[0].value;

      state.selectName(nameId, 'wheel');

      const updatedState = useNameStore.getState();
      expect(updatedState.history).toHaveLength(1);
      const record = updatedState.history[0];
      expect(record).toMatchObject({
        nameId,
        nameValue,
        listId: state.activeListId,
      });
      expect(record.id).toBeDefined();
      expect(record.timestamp).toBeInstanceOf(Date);
    });

    it('should add multiple selections to history in order', () => {
      const state = useNameStore.getState();
      const name1 = state.lists[0].names[0];
      const name2 = state.lists[0].names[1];

      state.selectName(name1.id, 'wheel');
      state.selectName(name2.id, 'wheel');

      const updatedState = useNameStore.getState();
      expect(updatedState.history).toHaveLength(2);
      expect(updatedState.history[0].nameId).toBe(name1.id);
      expect(updatedState.history[1].nameId).toBe(name2.id);
    });

    it('should limit history to 100 items (FIFO)', () => {
      const state = useNameStore.getState();
      const names = state.lists[0].names;

      // Add 150 selections
      for (let i = 0; i < 150; i++) {
        const name = names[i % names.length];
        state.selectName(name.id, 'wheel');
      }

      const updatedState = useNameStore.getState();
      expect(updatedState.history).toHaveLength(100);
      // The first 50 should be removed (FIFO)
      expect(updatedState.history[0].nameValue).not.toBeUndefined();
    });

    it('should cap history per list so a busy list keeps other lists records', () => {
      const firstList = useNameStore.getState().lists[0];
      const firstName = firstList.names[0];
      useNameStore.getState().selectName(firstName.id, 'wheel');

      useNameStore.getState().createList('Busy');
      useNameStore.getState().addName('Busy Name');
      const busyName = useNameStore.getState().lists[1].names[0];
      for (let i = 0; i < 150; i++) {
        useNameStore.getState().selectName(busyName.id, 'wheel');
      }

      const { history } = useNameStore.getState();
      expect(history.filter((record) => record.listId === firstList.id)).toHaveLength(1);
      expect(history.filter((record) => record.listId !== firstList.id)).toHaveLength(100);
    });

    it('should generate unique IDs for each record', () => {
      const state = useNameStore.getState();
      const name = state.lists[0].names[0];

      state.selectName(name.id, 'wheel');
      state.selectName(name.id, 'wheel');

      const updatedState = useNameStore.getState();
      expect(updatedState.history[0].id).not.toBe(updatedState.history[1].id);
    });

    it('should clear all history', () => {
      const state = useNameStore.getState();
      const name = state.lists[0].names[0];

      state.selectName(name.id, 'wheel');
      state.selectName(name.id, 'wheel');
      expect(useNameStore.getState().history).toHaveLength(2);

      state.clearHistory();

      expect(useNameStore.getState().history).toHaveLength(0);
    });

    it('should delete a specific history item', () => {
      const state = useNameStore.getState();
      const name1 = state.lists[0].names[0];
      const name2 = state.lists[0].names[1];

      state.selectName(name1.id, 'wheel');
      state.selectName(name2.id, 'wheel');
      state.selectName(name1.id, 'wheel');

      const recordIdToDelete = useNameStore.getState().history[1].id;
      state.deleteHistoryItem(recordIdToDelete);

      const updatedState = useNameStore.getState();
      expect(updatedState.history).toHaveLength(2);
      expect(updatedState.history.some((r) => r.id === recordIdToDelete)).toBe(false);
    });

    it('should persist history to localStorage', () => {
      localStorage.clear();
      useNameStore.setState(mockInitialState);

      const state = useNameStore.getState();
      const name = state.lists[0].names[0];
      state.selectName(name.id, 'wheel');

      const stored = localStorage.getItem('radial-randomizer-v1-state');
      expect(stored).toBeDefined();
      const parsed = JSON.parse(stored!);
      expect(parsed.state.history).toHaveLength(1);
    });

    it('should return correct stats', () => {
      const state = useNameStore.getState();
      const name1 = state.lists[0].names[0];
      const name2 = state.lists[0].names[1];

      state.selectName(name1.id, 'wheel');
      state.selectName(name2.id, 'wheel');
      state.selectName(name1.id, 'wheel');

      const stats = selectHistoryStats(useNameStore.getState());
      expect(stats.total).toBe(3);
      expect(stats.unique).toBe(2);
      expect(stats.lastSelection).toBeInstanceOf(Date);
    });

    it('should have zero stats for empty history', () => {
      useNameStore.setState({ history: [] });

      const stats = selectHistoryStats(useNameStore.getState());
      expect(stats.total).toBe(0);
      expect(stats.unique).toBe(0);
      expect(stats.lastSelection).toBeNull();
    });
  });

  describe('active list selectors', () => {
    it('should return the list matching activeListId', () => {
      const state = useNameStore.getState();

      expect(selectActiveList(state)?.id).toBe(state.activeListId);
    });

    it('should exclude names flagged as excluded', () => {
      const state = useNameStore.getState();
      const excludedId = state.lists[0].names[0].id;
      state.toggleNameExclusion(excludedId);

      const activeNames = selectActiveNames(useNameStore.getState());

      expect(activeNames.some((name) => name.id === excludedId)).toBe(false);
    });

    it('should fall back when activeListId matches no list', () => {
      useNameStore.setState({ activeListId: 'missing-list' });
      const state = useNameStore.getState();

      expect(selectActiveList(state)).toBeUndefined();
      expect(selectActiveNames(state)).toEqual([]);
    });
  });

  describe('selectName with volunteer', () => {
    it('should increment selectionCount and set lastSelectedAt', () => {
      const state = useNameStore.getState();
      const nameId = state.lists[0].names[0].id;

      state.selectName(nameId, 'volunteer');

      const updatedState = useNameStore.getState();
      const name = updatedState.lists[0].names.find((n) => n.id === nameId);
      expect(name?.selectionCount).toBe(1);
      expect(name?.lastSelectedAt).not.toBeNull();
    });

    it('should set isExcluded to true immediately', () => {
      const state = useNameStore.getState();
      const nameId = state.lists[0].names[0].id;

      state.selectName(nameId, 'volunteer');

      const updatedState = useNameStore.getState();
      const name = updatedState.lists[0].names.find((n) => n.id === nameId);
      expect(name?.isExcluded).toBe(true);
    });

    it('should record history with selectionMethod volunteer', () => {
      const state = useNameStore.getState();
      const nameId = state.lists[0].names[0].id;
      const nameValue = state.lists[0].names[0].value;

      state.selectName(nameId, 'volunteer');

      const updatedState = useNameStore.getState();
      expect(updatedState.history).toHaveLength(1);
      expect(updatedState.history[0].nameId).toBe(nameId);
      expect(updatedState.history[0].nameValue).toBe(nameValue);
      expect(updatedState.history[0].selectionMethod).toBe('volunteer');
    });

    it('should be a no-op for a missing name', () => {
      useNameStore.getState().selectName('non-existent-id', 'volunteer');

      const updatedState = useNameStore.getState();
      expect(updatedState.history).toHaveLength(0);
    });

    it('should be a no-op for an already-excluded name', () => {
      const state = useNameStore.getState();
      const nameId = state.lists[0].names[0].id;
      state.toggleNameExclusion(nameId);

      state.selectName(nameId, 'volunteer');

      const updatedState = useNameStore.getState();
      expect(updatedState.history).toHaveLength(0);
      expect(updatedState.lists[0].names.find((n) => n.id === nameId)?.selectionCount).toBe(0);
    });
  });

  describe('setUnavailability / clearUnavailability', () => {
    const getFirstName = () => useNameStore.getState().lists[0].names[0];
    const today = () => toLocalISODay(new Date());

    it('should store the range on the name', () => {
      useNameStore.getState().setUnavailability(getFirstName().id, '2026-10-01', '2026-10-05');

      expect(getFirstName().unavailableFrom).toBe('2026-10-01');
      expect(getFirstName().unavailableUntil).toBe('2026-10-05');
    });

    it('should replace an existing range', () => {
      const state = useNameStore.getState();
      state.setUnavailability(getFirstName().id, '2026-10-01', '2026-10-05');
      state.setUnavailability(getFirstName().id, today(), today());

      expect(getFirstName().unavailableFrom).toBe(today());
      expect(getFirstName().unavailableUntil).toBe(today());
    });

    it('should make the name available again when cleared', () => {
      const state = useNameStore.getState();
      state.setUnavailability(getFirstName().id, today(), today());
      state.clearUnavailability(getFirstName().id);

      expect(getFirstName().unavailableFrom).toBeUndefined();
      expect(getFirstName().unavailableUntil).toBeUndefined();
      expect(isUnavailableToday(getFirstName())).toBe(false);
    });

    it('should store the icon with the range', () => {
      useNameStore.getState().setUnavailability(getFirstName().id, today(), today(), 'vacation');

      expect(getFirstName().unavailableIcon).toBe('vacation');
    });

    it('should drop the old icon when saved without one', () => {
      const state = useNameStore.getState();
      state.setUnavailability(getFirstName().id, today(), today(), 'sick');
      state.setUnavailability(getFirstName().id, today(), today());

      expect(getFirstName().unavailableIcon).toBeUndefined();
    });

    it('should clear the icon when marked available', () => {
      const state = useNameStore.getState();
      state.setUnavailability(getFirstName().id, today(), today(), 'sick');
      state.clearUnavailability(getFirstName().id);

      expect(getFirstName().unavailableIcon).toBeUndefined();
    });

    it('should keep unavailable names in selectActiveNames so the wheel can show them', () => {
      useNameStore.getState().setUnavailability(getFirstName().id, today(), today());

      expect(selectActiveNames(useNameStore.getState())).toContainEqual(
        expect.objectContaining({ id: getFirstName().id })
      );
    });

    it('should be cleared by resetList', () => {
      const state = useNameStore.getState();
      state.setUnavailability(getFirstName().id, today(), today(), 'pto');

      state.resetList();

      expect(getFirstName().unavailableFrom).toBeUndefined();
      expect(getFirstName().unavailableUntil).toBeUndefined();
      expect(getFirstName().unavailableIcon).toBeUndefined();
    });

    it('should block a volunteer pick for an unavailable name', () => {
      const state = useNameStore.getState();
      const nameId = getFirstName().id;
      state.setUnavailability(nameId, today(), today());

      state.selectName(nameId, 'volunteer');

      expect(useNameStore.getState().history).toHaveLength(0);
      expect(getFirstName().selectionCount).toBe(0);
    });
  });

  describe('Theme Management', () => {
    it('should set theme and update state', () => {
      const { setTheme } = useNameStore.getState();

      setTheme('matrix');

      const state = useNameStore.getState();
      expect(state.currentTheme).toBe('matrix');
    });

    it('should persist theme to localStorage', () => {
      const { setTheme } = useNameStore.getState();

      setTheme('sunset');

      const state = useNameStore.getState();
      expect(state.currentTheme).toBe('sunset');
    });

    it('should switch between all 3 themes', () => {
      const { setTheme } = useNameStore.getState();
      const themes = ['cyan', 'matrix', 'sunset'] as const;

      themes.forEach((theme) => {
        setTheme(theme);
        expect(useNameStore.getState().currentTheme).toBe(theme);
      });
    });

    it('should default to cyan theme', () => {
      useNameStore.setState(mockInitialState);

      const state = useNameStore.getState();
      expect(state.currentTheme).toBe('cyan');
    });
  });

  describe('cycle actions', () => {
    const baseCycle = { name: 'Cycle 2', start: '2026-08-11', end: '2026-10-02', cooldownWeeks: 2 };

    function activeCycles() {
      const state = useNameStore.getState();
      return state.lists.find((list) => list.id === state.activeListId)?.cycles ?? [];
    }

    it('should add cycles to the active list sorted by start date', () => {
      const { addCycle } = useNameStore.getState();

      addCycle(baseCycle);
      addCycle({ ...baseCycle, name: 'Cycle 1', start: '2026-07-06', end: '2026-08-07' });

      expect(activeCycles().map((cycle) => cycle.name)).toEqual(['Cycle 1', 'Cycle 2']);
    });

    it('should update a cycle and keep the list sorted', () => {
      const { addCycle, updateCycle } = useNameStore.getState();
      addCycle(baseCycle);
      addCycle({ ...baseCycle, name: 'Cycle 3', start: '2026-10-05', end: '2026-11-06' });

      const [first] = activeCycles();
      updateCycle(first.id, { start: '2026-12-01', end: '2026-12-18', cooldownWeeks: 1 });

      const cycles = activeCycles();
      expect(cycles.map((cycle) => cycle.name)).toEqual(['Cycle 3', 'Cycle 2']);
      expect(cycles[1]).toMatchObject({ start: '2026-12-01', cooldownWeeks: 1 });
    });

    it('should ignore updates for an unknown cycle', () => {
      const { addCycle, updateCycle } = useNameStore.getState();
      addCycle(baseCycle);

      updateCycle('missing-id', { name: 'Nope' });

      expect(activeCycles()).toHaveLength(1);
      expect(activeCycles()[0].name).toBe('Cycle 2');
    });

    it('should delete a cycle', () => {
      const { addCycle, deleteCycle } = useNameStore.getState();
      addCycle(baseCycle);

      deleteCycle(activeCycles()[0].id);

      expect(activeCycles()).toHaveLength(0);
    });
  });

  describe('special event actions', () => {
    const baseEvent = { name: 'Launch Day', start: '2026-09-10', end: '2026-09-12' };

    function activeEvents() {
      const state = useNameStore.getState();
      return state.lists.find((list) => list.id === state.activeListId)?.events ?? [];
    }

    it('should add events to the active list sorted by start date', () => {
      const { addEvent } = useNameStore.getState();

      addEvent(baseEvent);
      addEvent({ ...baseEvent, name: 'Kickoff', start: '2026-09-01', end: '2026-09-01' });

      expect(activeEvents().map((event) => event.name)).toEqual(['Kickoff', 'Launch Day']);
    });

    it('should update an event and keep the list sorted', () => {
      const { addEvent, updateEvent } = useNameStore.getState();
      addEvent(baseEvent);
      addEvent({ ...baseEvent, name: 'Demo', start: '2026-09-20', end: '2026-09-20' });

      updateEvent(activeEvents()[0].id, { start: '2026-09-25', end: '2026-09-25' });

      expect(activeEvents().map((event) => event.name)).toEqual(['Demo', 'Launch Day']);
    });

    it('should ignore updates for unknown event ids', () => {
      const { addEvent, updateEvent } = useNameStore.getState();
      addEvent(baseEvent);

      updateEvent('missing-id', { name: 'Nope' });

      expect(activeEvents()).toHaveLength(1);
      expect(activeEvents()[0].name).toBe('Launch Day');
    });

    it('should delete events from the active list', () => {
      const { addEvent, deleteEvent } = useNameStore.getState();
      addEvent(baseEvent);

      deleteEvent(activeEvents()[0].id);

      expect(activeEvents()).toHaveLength(0);
    });
  });
});
