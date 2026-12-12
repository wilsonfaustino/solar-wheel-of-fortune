import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { DEFAULT_NAMES } from '../constants/defaults';
import { DEFAULT_THEME } from '../constants/themes';
import type { UnavailabilityIconId } from '../constants/unavailability';
import type {
  Cycle,
  Name,
  NameList,
  SelectionMethod,
  SelectionRecord,
  SpecialEvent,
} from '../types/name';
import type { Theme } from '../types/theme';
import { mergeSharedList } from '../utils/mergeSharedList';
import { filterValidNames, isUnavailableToday } from '../utils/name';
import type { ParsedSharedList } from '../utils/shareList';

function createName(value: string): Name {
  return {
    id: crypto.randomUUID(),
    value,
    weight: 1.0,
    createdAt: new Date(),
    lastSelectedAt: null,
    selectionCount: 0,
    isExcluded: false,
    categoryId: null,
  };
}

function createEmptyList(title: string, description?: string): NameList {
  return {
    id: crypto.randomUUID(),
    title,
    description,
    names: [],
    cycles: [],
    events: [],
    history: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

const HISTORY_LIMIT = 100;
const NO_HISTORY: SelectionRecord[] = [];

function keepLatestRecords(history: SelectionRecord[]): SelectionRecord[] {
  return history.slice(-HISTORY_LIMIT);
}

const STORE_VERSION = 1;

type PersistedState = Pick<NameState, 'lists' | 'activeListId' | 'currentTheme'>;

/** Version 0 kept one global history array; version 1 keeps each list's records inside the list. */
function migrateToPerListHistory(persisted: Record<string, unknown>): Record<string, unknown> {
  const { history, ...rest } = persisted as { history?: SelectionRecord[]; lists?: NameList[] };
  if (!rest.lists) return rest;
  const globalHistory = history ?? [];
  return {
    ...rest,
    lists: rest.lists.map((list) => ({
      ...list,
      history: keepLatestRecords(globalHistory.filter((record) => record.listId === list.id)),
    })),
  };
}

const initialList = { ...createEmptyList('Default List'), names: DEFAULT_NAMES.map(createName) };
const NO_NAMES: Name[] = [];
const NO_CYCLES: Cycle[] = [];
const NO_EVENTS: SpecialEvent[] = [];

function compareStart(a: Cycle | SpecialEvent, b: Cycle | SpecialEvent) {
  return a.start.localeCompare(b.start);
}

function clearSelection(name: Name) {
  name.lastSelectedAt = null;
  name.selectionCount = 0;
}

function clearRange(name: Name) {
  name.unavailableFrom = undefined;
  name.unavailableUntil = undefined;
  name.unavailableIcon = undefined;
}

interface NameState {
  lists: NameList[];
  activeListId: string | null;
  currentTheme: Theme;
}

interface NameActions {
  addName: (value: string) => void;
  deleteName: (nameId: string) => void;
  updateName: (nameId: string, updates: Partial<Name>) => void;
  setActiveList: (listId: string) => void;
  createList: (title: string) => void;
  importList: (shared: ParsedSharedList) => void;
  deleteList: (listId: string) => void;
  updateListTitle: (listId: string, title: string) => void;
  toggleNameExclusion: (nameId: string) => void;
  setUnavailability: (
    nameId: string,
    from: string,
    until: string,
    icon?: UnavailabilityIconId
  ) => void;
  clearUnavailability: (nameId: string) => void;
  clearSelections: () => void;
  resetList: () => void;
  bulkAddNames: (names: string[]) => void;
  selectName: (nameId: string, selectionMethod: SelectionMethod) => void;
  clearHistory: () => void;
  deleteHistoryItem: (id: string) => void;
  setTheme: (theme: Theme) => void;
  addCycle: (cycle: Omit<Cycle, 'id'>) => void;
  updateCycle: (cycleId: string, updates: Partial<Omit<Cycle, 'id'>>) => void;
  deleteCycle: (cycleId: string) => void;
  addEvent: (event: Omit<SpecialEvent, 'id'>) => void;
  updateEvent: (eventId: string, updates: Partial<Omit<SpecialEvent, 'id'>>) => void;
  deleteEvent: (eventId: string) => void;
}

type NameStore = NameState & NameActions;

export const useNameStore = create<NameStore>()(
  persist(
    immer((set) => {
      function editList(edit: (list: NameList) => void) {
        set((draft) => {
          const list = selectActiveList(draft);
          if (!list) return;
          edit(list);
          list.updatedAt = new Date();
        });
      }

      function editName(id: string, edit: (name: Name) => void) {
        set((draft) => {
          const list = selectActiveList(draft);
          const name = list?.names.find((entry) => entry.id === id);
          if (!list || !name) return;
          edit(name);
          list.updatedAt = new Date();
        });
      }

      return {
        lists: [initialList],
        activeListId: initialList.id,
        currentTheme: DEFAULT_THEME,

        addCycle: (cycle) =>
          editList((list) => {
            list.cycles ??= [];
            list.cycles.push({ ...cycle, id: crypto.randomUUID() });
            list.cycles.sort(compareStart);
          }),

        updateCycle: (cycleId, updates) => {
          set((draft) => {
            const activeList = selectActiveList(draft);
            const cycle = activeList?.cycles?.find((c) => c.id === cycleId);
            if (!activeList || !cycle) return;
            Object.assign(cycle, updates);
            activeList.cycles?.sort(compareStart);
            activeList.updatedAt = new Date();
          });
        },

        deleteCycle: (cycleId) => {
          set((draft) => {
            const activeList = selectActiveList(draft);
            if (!activeList?.cycles) return;
            activeList.cycles = activeList.cycles.filter((c) => c.id !== cycleId);
            activeList.updatedAt = new Date();
          });
        },

        addEvent: (event) =>
          editList((list) => {
            list.events ??= [];
            list.events.push({ ...event, id: crypto.randomUUID() });
            list.events.sort(compareStart);
          }),

        updateEvent: (eventId, updates) => {
          set((draft) => {
            const activeList = selectActiveList(draft);
            const event = activeList?.events?.find((e) => e.id === eventId);
            if (!activeList || !event) return;
            Object.assign(event, updates);
            activeList.events?.sort(compareStart);
            activeList.updatedAt = new Date();
          });
        },

        deleteEvent: (eventId) => {
          set((draft) => {
            const activeList = selectActiveList(draft);
            if (!activeList?.events) return;
            activeList.events = activeList.events.filter((e) => e.id !== eventId);
            activeList.updatedAt = new Date();
          });
        },

        addName: (value) => {
          const trimmedValue = value.trim().toUpperCase();
          if (trimmedValue)
            editList((list) => {
              list.names.push(createName(trimmedValue));
            });
        },
        deleteName: (nameId) =>
          editList((list) => {
            list.names = list.names.filter((name) => name.id !== nameId);
          }),
        updateName: (nameId, updates) => editName(nameId, (name) => Object.assign(name, updates)),

        importList: (shared) => {
          set((draft) => {
            const title = shared.title.trim().toLowerCase();
            let target = draft.lists.find((list) => list.title.trim().toLowerCase() === title);
            if (!target) {
              target = createEmptyList(shared.title, shared.description);
              draft.lists.push(target);
            }
            mergeSharedList(target, shared);
            target.history = keepLatestRecords(target.history);
            target.updatedAt = new Date();
            draft.activeListId = target.id;
          });
        },

        setActiveList: (listId) => {
          set((draft) => {
            draft.activeListId = listId;
          });
        },

        createList: (title) => {
          set((draft) => {
            const newList = createEmptyList(title.trim() || 'New List');
            draft.lists.push(newList);
            draft.activeListId = newList.id;
          });
        },

        deleteList: (listId) => {
          set((draft) => {
            if (draft.lists.length <= 1) return;

            const index = draft.lists.findIndex((list) => list.id === listId);
            if (index !== -1) {
              draft.lists.splice(index, 1);
              if (draft.activeListId === listId) {
                draft.activeListId = draft.lists[0].id;
              }
            }
          });
        },

        updateListTitle: (listId, title) => {
          set((draft) => {
            const list = draft.lists.find((l) => l.id === listId);
            if (list) {
              list.title = title.trim() || 'Untitled List';
              list.updatedAt = new Date();
            }
          });
        },

        toggleNameExclusion: (nameId) =>
          editName(nameId, (name) => {
            name.isExcluded = !name.isExcluded;
          }),
        setUnavailability: (nameId, from, until, icon) =>
          editName(nameId, (name) => {
            name.unavailableFrom = from;
            name.unavailableUntil = until;
            name.unavailableIcon = icon;
          }),
        clearUnavailability: (nameId) => editName(nameId, clearRange),
        clearSelections: () => editList((list) => list.names.forEach(clearSelection)),
        resetList: () =>
          editList((list) => {
            for (const name of list.names) {
              clearSelection(name);
              name.isExcluded = false;
              clearRange(name);
            }
          }),
        bulkAddNames: (names) =>
          editList((list) => {
            const validNames = filterValidNames(names.map((name) => name.toUpperCase()));
            for (const value of validNames) list.names.push(createName(value));
          }),

        selectName: (nameId, selectionMethod) => {
          set((draft) => {
            const activeList = selectActiveList(draft);
            const name = activeList?.names.find((n) => n.id === nameId);
            if (!activeList || !name || name.isExcluded || isUnavailableToday(name)) return;

            name.selectionCount += 1;
            name.lastSelectedAt = new Date();
            // A volunteer leaves the draw at once; a wheel pick leaves it later, through the auto-exclude setting
            if (selectionMethod === 'volunteer') name.isExcluded = true;
            activeList.updatedAt = new Date();

            const record: SelectionRecord = {
              id: crypto.randomUUID(),
              nameId,
              nameValue: name.value,
              listId: activeList.id,
              timestamp: new Date(),
              sessionId: '',
              spinDuration: 0,
              selectionMethod,
            };
            activeList.history.push(record);
            activeList.history = keepLatestRecords(activeList.history);
          });
        },

        clearHistory: () => {
          set((draft) => {
            const activeList = selectActiveList(draft);
            if (activeList) activeList.history = [];
          });
        },

        deleteHistoryItem: (id) => {
          set((draft) => {
            const activeList = selectActiveList(draft);
            if (activeList)
              activeList.history = activeList.history.filter((item) => item.id !== id);
          });
        },

        setTheme: (theme) => {
          set((draft) => {
            draft.currentTheme = theme;
          });
        },
      };
    }),
    {
      name: 'radial-randomizer-v1-state',
      version: STORE_VERSION,
      partialize: (state): PersistedState => ({
        lists: state.lists,
        activeListId: state.activeListId,
        currentTheme: state.currentTheme,
      }),
      migrate: (persisted, version) => {
        let state = persisted as Record<string, unknown>;
        if (version < 1) state = migrateToPerListHistory(state);
        return state as PersistedState;
      },
    }
  )
);

export type ActiveListSlice = Pick<NameState, 'lists' | 'activeListId'>;

export const selectActiveList = (state: ActiveListSlice): NameList | undefined =>
  state.lists.find((list) => list.id === state.activeListId);

export const selectActiveHistory = (state: ActiveListSlice): SelectionRecord[] =>
  selectActiveList(state)?.history ?? NO_HISTORY;

export const selectListNames = (state: ActiveListSlice) =>
  selectActiveList(state)?.names ?? NO_NAMES;
export const selectActiveCycles = (state: ActiveListSlice) =>
  selectActiveList(state)?.cycles ?? NO_CYCLES;
export const selectActiveEvents = (state: ActiveListSlice) =>
  selectActiveList(state)?.events ?? NO_EVENTS;

export const selectActiveNames = (state: ActiveListSlice): Name[] =>
  selectListNames(state).filter((name) => !name.isExcluded);
