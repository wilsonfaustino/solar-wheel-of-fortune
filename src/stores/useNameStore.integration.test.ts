import { beforeEach, describe, expect, it } from 'vitest';
import { clearPersistedState } from '@/test/integration-helpers';
import { defaultNameList, sampleSelectionHistory } from '@/test/test-data';
import { selectActiveHistory, useNameStore } from './useNameStore';

describe('useNameStore Integration Tests', () => {
  beforeEach(() => {
    clearPersistedState();
  });

  describe('Multi-List Operations Flow', () => {
    it('should create, switch, and isolate lists with proper state management', () => {
      const { createList, addName, setActiveList } = useNameStore.getState();

      createList('Team A');
      createList('Team B');

      const teamAId = useNameStore.getState().lists.find((l) => l.title === 'Team A')?.id;
      const teamBId = useNameStore.getState().lists.find((l) => l.title === 'Team B')?.id;

      expect(teamAId).toBeDefined();
      expect(teamBId).toBeDefined();

      setActiveList(teamAId!);
      addName('Alice');
      addName('Bob');

      setActiveList(teamBId!);
      addName('Charlie');

      const state = useNameStore.getState();
      const teamA = state.lists.find((l) => l.title === 'Team A');
      const teamB = state.lists.find((l) => l.title === 'Team B');

      expect(teamA?.names).toHaveLength(2);
      expect(teamB?.names).toHaveLength(1);
      expect(teamA?.names.some((n) => n.value === 'CHARLIE')).toBe(false);
      expect(teamB?.names.some((n) => n.value === 'ALICE')).toBe(false);
    });

    it('should handle list deletion and revert to default list', () => {
      const { createList, deleteList, setActiveList } = useNameStore.getState();

      createList('Temporary List');
      const tempListId = useNameStore
        .getState()
        .lists.find((l) => l.title === 'Temporary List')?.id;

      setActiveList(tempListId!);
      deleteList(tempListId!);

      const state = useNameStore.getState();
      expect(state.lists.some((l) => l.title === 'Temporary List')).toBe(false);
      expect(state.activeListId).not.toBe(tempListId);
    });
  });

  describe('Name Exclusion Workflow', () => {
    it('should exclude name and verify it is not selectable', () => {
      useNameStore.setState({
        lists: [defaultNameList],
        activeListId: 'default',
        currentTheme: 'cyan',
      });

      const { toggleNameExclusion } = useNameStore.getState();
      const bobId = defaultNameList.names.find((n) => n.value === 'Bob')?.id;

      toggleNameExclusion(bobId!);

      const state = useNameStore.getState();
      const activeList = state.lists.find((l) => l.id === state.activeListId);
      const bob = activeList?.names.find((n) => n.id === bobId);
      const selectableNames = activeList?.names.filter((n) => !n.isExcluded);

      expect(bob?.isExcluded).toBe(true);
      expect(selectableNames).toHaveLength(4);
      expect(selectableNames?.some((n) => n.value === 'Bob')).toBe(false);

      toggleNameExclusion(bobId!);

      const updatedState = useNameStore.getState();
      const updatedList = updatedState.lists.find((l) => l.id === updatedState.activeListId);
      const updatedBob = updatedList?.names.find((n) => n.id === bobId);

      expect(updatedBob?.isExcluded).toBe(false);
    });
  });

  describe('Selection History Flow', () => {
    it('should record selections and maintain FIFO limit', () => {
      useNameStore.setState({
        lists: [defaultNameList],
        activeListId: 'default',
        currentTheme: 'cyan',
      });

      const { selectName } = useNameStore.getState();
      const alice = defaultNameList.names[0];
      const bob = defaultNameList.names[1];
      const charlie = defaultNameList.names[2];

      selectName(alice.id, 'wheel');
      selectName(bob.id, 'wheel');
      selectName(charlie.id, 'wheel');

      const state = useNameStore.getState();
      expect(selectActiveHistory(state)).toHaveLength(3);
      expect(selectActiveHistory(state)[0].nameValue).toBe('Alice');
      expect(selectActiveHistory(state)[1].nameValue).toBe('Bob');
      expect(selectActiveHistory(state)[2].nameValue).toBe('Charlie');

      for (let i = 0; i < 47; i++) {
        const name = defaultNameList.names[i % 5];
        selectName(name.id, 'wheel');
      }

      const finalState = useNameStore.getState();
      expect(selectActiveHistory(finalState).length).toBeGreaterThanOrEqual(50);
      expect(selectActiveHistory(finalState).length).toBeLessThanOrEqual(51);
    });

    it('should delete single record and clear all history', () => {
      useNameStore.setState({
        lists: [{ ...defaultNameList, history: sampleSelectionHistory }],
        activeListId: 'default',
        currentTheme: 'cyan',
      });

      const { deleteHistoryItem, clearHistory } = useNameStore.getState();
      const firstRecordId = sampleSelectionHistory[0].id;

      deleteHistoryItem(firstRecordId);

      let state = useNameStore.getState();
      expect(selectActiveHistory(state)).toHaveLength(2);
      expect(selectActiveHistory(state).some((r) => r.id === firstRecordId)).toBe(false);

      clearHistory();

      state = useNameStore.getState();
      expect(selectActiveHistory(state)).toHaveLength(0);
    });
  });

  describe('Bulk Operations Flow', () => {
    it('should bulk add names and clear selections', () => {
      useNameStore.setState({
        lists: [defaultNameList],
        activeListId: 'default',
        currentTheme: 'cyan',
      });

      const { bulkAddNames, clearSelections, selectName } = useNameStore.getState();
      const names = ['Frank', 'Grace', 'Heidi'];

      bulkAddNames(names);

      let state = useNameStore.getState();
      const activeList = state.lists.find((l) => l.id === state.activeListId);
      expect(activeList?.names).toHaveLength(8);

      const frank = activeList?.names.find((n) => n.value === 'FRANK');
      const grace = activeList?.names.find((n) => n.value === 'GRACE');

      selectName(frank!.id, 'wheel');
      selectName(grace!.id, 'wheel');

      state = useNameStore.getState();
      expect(selectActiveHistory(state)).toHaveLength(2);

      clearSelections();

      state = useNameStore.getState();
      const updatedList = state.lists.find((l) => l.id === state.activeListId);
      expect(updatedList?.names.every((n) => n.selectionCount === 0)).toBe(true);
    });
  });

  describe('Theme Management Flow', () => {
    it('should update theme in store state', () => {
      const { setTheme } = useNameStore.getState();

      setTheme('matrix');

      const state = useNameStore.getState();
      expect(state.currentTheme).toBe('matrix');

      setTheme('sunset');
      const updatedState = useNameStore.getState();
      expect(updatedState.currentTheme).toBe('sunset');
    });
  });

  describe('Complete Workflow Integration', () => {
    it('should handle complex multi-list workflow with selections and history', () => {
      const { createList, addName, selectName, setActiveList } = useNameStore.getState();

      createList('Team A');
      createList('Team B');

      const teamAId = useNameStore.getState().lists.find((l) => l.title === 'Team A')?.id;
      const teamBId = useNameStore.getState().lists.find((l) => l.title === 'Team B')?.id;

      setActiveList(teamAId!);
      addName('Alice');
      addName('Bob');

      const alice = useNameStore
        .getState()
        .lists.find((l) => l.id === teamAId)
        ?.names.find((n) => n.value === 'ALICE');

      if (alice) {
        selectName(alice.id, 'wheel');
      }

      setActiveList(teamBId!);
      addName('Charlie');

      const finalState = useNameStore.getState();
      expect(finalState.lists).toHaveLength(3);
      expect(finalState.activeListId).toBe(teamBId);
      expect(selectActiveHistory(finalState)).toHaveLength(0);

      const teamA = finalState.lists.find((l) => l.title === 'Team A');
      const teamB = finalState.lists.find((l) => l.title === 'Team B');

      expect(teamA?.history).toHaveLength(1);
      expect(teamA?.names).toHaveLength(2);
      expect(teamB?.names).toHaveLength(1);
      expect(teamA?.names.some((n) => n.value === 'CHARLIE')).toBe(false);
    });
  });
});

describe('importList', () => {
  const shared = {
    includesState: true,
    title: 'Squad A',
    names: [
      {
        value: 'ALICE',
        weight: 1,
        createdAt: new Date('2026-01-01'),
        lastSelectedAt: new Date('2026-02-01'),
        selectionCount: 3,
        isExcluded: true,
        categoryId: null,
      },
    ],
    cycles: [{ name: 'Q1', start: '2026-01-01', end: '2026-03-31', cooldownWeeks: 2 }],
    events: [{ name: 'Demo', start: '2026-02-10', end: '2026-02-11' }],
    history: [
      { nameValue: 'ALICE', timestamp: '2026-02-01T00:00:00.000Z', sessionId: '', spinDuration: 0 },
    ],
  };

  function activeList() {
    const state = useNameStore.getState();
    return state.lists.find((list) => list.id === state.activeListId);
  }

  beforeEach(() => {
    useNameStore.setState({
      lists: [
        {
          history: [],
          id: 'existing',
          title: 'Squad A',
          names: [
            {
              id: 'kept',
              value: 'ALICE',
              weight: 1,
              createdAt: new Date('2025-01-01'),
              lastSelectedAt: null,
              selectionCount: 0,
              isExcluded: false,
              categoryId: null,
            },
          ],
          cycles: [],
          events: [],
          createdAt: new Date('2025-01-01'),
          updatedAt: new Date('2025-01-01'),
        },
      ],
      activeListId: 'existing',
    });
  });

  it('merges into a list with the same title, keeping name ids', () => {
    useNameStore.getState().importList(shared);

    const list = activeList();
    expect(useNameStore.getState().lists).toHaveLength(1);
    expect(list?.id).toBe('existing');
    expect(list?.names).toHaveLength(1);
    expect(list?.names[0]).toMatchObject({ id: 'kept', selectionCount: 3, isExcluded: true });
    expect(list?.cycles).toHaveLength(1);
    expect(list?.events).toHaveLength(1);
  });

  it('matches the first local duplicate and indexes new entries within one file', () => {
    const state = useNameStore.getState();
    state.addName('Alice');
    const bob = { ...shared.names[0], value: 'BOB' };
    const pick = { ...shared.history[0], nameValue: 'BOB' };
    state.importList({
      ...shared,
      names: [...shared.names, bob, { ...bob, weight: 2 }],
      cycles: [...shared.cycles, { ...shared.cycles[0], cooldownWeeks: 3 }],
      events: [...shared.events, ...shared.events],
      history: [...shared.history, pick, pick],
    });
    const list = activeList();
    expect(list?.names).toMatchObject([
      { id: 'kept', selectionCount: 3 },
      { value: 'ALICE', selectionCount: 0 },
      { value: 'BOB', weight: 2 },
    ]);
    expect(list?.history.map((record) => record.nameId)).toEqual(['kept', list?.names[2].id]);
    expect(list?.cycles).toMatchObject([{ cooldownWeeks: 3 }]);
    expect(list?.events).toHaveLength(1);
  });

  it('rebuilds history records against the merged names', () => {
    useNameStore.getState().importList(shared);

    const [record] = selectActiveHistory(useNameStore.getState());
    expect(record).toMatchObject({ nameId: 'kept', listId: 'existing', nameValue: 'ALICE' });
    expect(record.timestamp).toEqual(new Date('2026-02-01T00:00:00.000Z'));
  });

  it('drops history records with no matching name', () => {
    useNameStore.getState().importList({
      ...shared,
      history: [
        {
          nameValue: 'GHOST',
          timestamp: '2026-02-01T00:00:00.000Z',
          sessionId: '',
          spinDuration: 0,
        },
      ],
    });

    expect(selectActiveHistory(useNameStore.getState())).toHaveLength(0);
  });

  it('leaves local selection state alone when the file carries none', () => {
    useNameStore.setState((current) => ({
      lists: current.lists.map((list) => ({
        ...list,
        names: list.names.map((name) => ({ ...name, selectionCount: 5, isExcluded: true })),
      })),
    }));

    useNameStore.getState().importList({ ...shared, includesState: false });

    expect(activeList()?.names[0]).toMatchObject({ selectionCount: 5, isExcluded: true });
  });

  it('does not duplicate history records on a second import', () => {
    useNameStore.getState().importList(shared);
    useNameStore.getState().importList(shared);

    expect(selectActiveHistory(useNameStore.getState())).toHaveLength(1);
  });

  it('keeps history in chronological order after an import', () => {
    useNameStore.setState((current) => ({
      lists: current.lists.map((list) => ({
        ...list,
        history: [
          {
            id: 'local',
            nameId: 'kept',
            nameValue: 'ALICE',
            listId: 'existing',
            timestamp: new Date('2026-03-01'),
            sessionId: '',
            spinDuration: 0,
          },
        ],
      })),
    }));

    useNameStore.getState().importList(shared);

    const timestamps = selectActiveHistory(useNameStore.getState()).map((record) =>
      record.timestamp.getTime()
    );
    expect(timestamps).toEqual([...timestamps].sort((first, second) => first - second));
    expect(selectActiveHistory(useNameStore.getState()).at(-1)?.id).toBe('local');
  });

  it('creates a new active list when no title matches', () => {
    useNameStore.getState().importList({ ...shared, title: 'Squad B' });

    expect(useNameStore.getState().lists).toHaveLength(2);
    expect(activeList()?.title).toBe('Squad B');
    expect(activeList()?.names[0].id).not.toBe('kept');
  });

  it('does not duplicate cycles and events on a second import', () => {
    useNameStore.getState().importList(shared);
    useNameStore.getState().importList(shared);

    expect(activeList()?.cycles).toHaveLength(1);
    expect(activeList()?.events).toHaveLength(1);
  });
});
