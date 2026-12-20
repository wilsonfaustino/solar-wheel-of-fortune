import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { DEFAULT_NAMES } from '../constants/defaults';
import type { UnavailabilityIconId } from '../constants/unavailability';
import type {
  Cycle,
  Name,
  NameList,
  SelectionMethod,
  SelectionRecord,
  SpecialEvent,
} from '../types/name';
import { filterValidNames, isUnavailableToday } from '../utils/name';
import type { ParsedSharedList } from '../utils/shareList';
import { byTimestamp, nowTimestamp, readTimestamp } from '../utils/timestamp';
// Loads first so the settings store copies the legacy theme before this store rewrites its saved value.
import './useSettingsStore';

function generateId(): string {
  return crypto.randomUUID();
}

function createName(value: string): Name {
  return {
    id: generateId(),
    value,
    weight: 1.0,
    createdAt: nowTimestamp(),
    lastSelectedAt: null,
    selectionCount: 0,
    isExcluded: false,
  };
}

function createEmptyList(title: string, description?: string): NameList {
  const createdAt = nowTimestamp();
  return {
    id: generateId(),
    title,
    description,
    names: [],
    cycles: [],
    events: [],
    history: [],
    createdAt,
    updatedAt: createdAt,
  };
}

const HISTORY_LIMIT = 100;
const NO_HISTORY: SelectionRecord[] = [];

function keepLatestRecords(history: SelectionRecord[]): SelectionRecord[] {
  return history.slice(-HISTORY_LIMIT);
}

const STORE_VERSION = 3;

type PersistedState = Pick<NameState, 'lists' | 'activeListId'>;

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

/**
 * Version 1 kept the date fields as whatever JSON made of a Date; version 2 keeps canonical ISO text.
 * A value that is not a date (an invalid Date saves as null) gets the migration time, or drops the record.
 */
function migrateToISOTimestamps(persisted: Record<string, unknown>): Record<string, unknown> {
  const { lists } = persisted as { lists?: NameList[] };
  if (!lists) return persisted;
  const migratedAt = nowTimestamp();
  return {
    ...persisted,
    lists: lists.map((list) => ({
      ...list,
      createdAt: readTimestamp(list.createdAt) ?? migratedAt,
      updatedAt: readTimestamp(list.updatedAt) ?? migratedAt,
      names: (list.names ?? []).map((name) => ({
        ...name,
        createdAt: readTimestamp(name.createdAt) ?? migratedAt,
        lastSelectedAt: readTimestamp(name.lastSelectedAt),
      })),
      history: (list.history ?? [])
        .flatMap((record) => {
          const timestamp = readTimestamp(record.timestamp);
          return timestamp ? [{ ...record, timestamp }] : [];
        })
        .sort(byTimestamp),
    })),
  };
}

type SavedName = Name & { categoryId?: unknown };
type SavedRecord = SelectionRecord & { sessionId?: unknown; spinDuration?: unknown };

/** Version 2 saved categoryId on names and sessionId and spinDuration on records; none held a value. */
function migrateDropEmptyFields(persisted: Record<string, unknown>): Record<string, unknown> {
  const { lists } = persisted as { lists?: NameList[] };
  if (!lists) return persisted;
  return {
    ...persisted,
    lists: lists.map((list) => ({
      ...list,
      names: ((list.names ?? []) as SavedName[]).map(
        ({ categoryId: _categoryId, ...name }) => name
      ),
      history: ((list.history ?? []) as SavedRecord[]).map(
        ({ sessionId: _sessionId, spinDuration: _spinDuration, ...record }) => record
      ),
    })),
  };
}

const initialList = createEmptyList('Default List');
initialList.names = DEFAULT_NAMES.map(createName);

interface NameState {
  lists: NameList[];
  activeListId: string | null;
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
  addCycle: (cycle: Omit<Cycle, 'id'>) => void;
  updateCycle: (cycleId: string, updates: Partial<Omit<Cycle, 'id'>>) => void;
  deleteCycle: (cycleId: string) => void;
  addEvent: (event: Omit<SpecialEvent, 'id'>) => void;
  updateEvent: (eventId: string, updates: Partial<Omit<SpecialEvent, 'id'>>) => void;
  deleteEvent: (eventId: string) => void;
}

type NameStore = NameState & NameActions;

// Preserve the first matching local id when a list contains duplicate names.
function indexFirst<T>(items: T[], key: (item: T) => string) {
  const index = new Map<string, T>();
  for (const item of items) {
    const id = key(item);
    if (!index.has(id)) index.set(id, item);
  }
  return index;
}

function mergeNames(target: NameList, shared: ParsedSharedList) {
  const names = indexFirst(target.names, (name) => name.value);
  for (const incoming of shared.names) {
    const existing = names.get(incoming.value);
    if (!existing) {
      const name = { ...incoming, id: generateId() };
      target.names.push(name);
      names.set(name.value, name);
      continue;
    }
    existing.weight = incoming.weight;
    if (shared.includesState) {
      existing.isExcluded = incoming.isExcluded;
      existing.selectionCount = incoming.selectionCount;
      existing.lastSelectedAt = incoming.lastSelectedAt;
    }
  }
  return names;
}

function scheduleKey({ name, start, end }: Pick<Cycle, 'name' | 'start' | 'end'>) {
  return JSON.stringify([name, start, end]);
}

function mergeSchedule(target: NameList, shared: ParsedSharedList) {
  target.cycles ??= [];
  const cycles = indexFirst(target.cycles, scheduleKey);
  for (const incoming of shared.cycles) {
    const key = scheduleKey(incoming);
    const existing = cycles.get(key);
    if (existing) {
      existing.cooldownWeeks = incoming.cooldownWeeks;
    } else {
      const cycle = { ...incoming, id: generateId() };
      target.cycles.push(cycle);
      cycles.set(key, cycle);
    }
  }

  target.events ??= [];
  const events = new Set(target.events.map(scheduleKey));
  for (const event of shared.events) {
    const key = scheduleKey(event);
    if (events.has(key)) continue;
    target.events.push({ ...event, id: generateId() });
    events.add(key);
  }
}

function mergeHistory(
  target: NameList,
  history: ParsedSharedList['history'],
  names: Map<string, Name>
) {
  const known = new Set(target.history.map((record) => `${record.nameId}:${record.timestamp}`));
  for (const record of history) {
    const name = names.get(record.nameValue);
    if (!name) continue;
    const key = `${name.id}:${record.timestamp}`;
    if (known.has(key)) continue;
    known.add(key);
    target.history.push({
      id: generateId(),
      nameId: name.id,
      nameValue: record.nameValue,
      listId: target.id,
      timestamp: record.timestamp,
      selectionMethod: record.selectionMethod,
    });
  }
  target.history.sort(byTimestamp);
  target.history = keepLatestRecords(target.history);
}

type ScheduledItem = Cycle | SpecialEvent;

function byStart(a: ScheduledItem, b: ScheduledItem) {
  return a.start.localeCompare(b.start);
}

function updateScheduled<T extends ScheduledItem>(
  items: T[] | undefined,
  id: string,
  updates: Partial<Omit<T, 'id'>>
) {
  const item = items?.find((entry) => entry.id === id);
  if (!item) return false;
  Object.assign(item, updates);
  items?.sort(byStart);
  return true;
}

function clearAvailability(name: Name) {
  name.unavailableFrom = undefined;
  name.unavailableUntil = undefined;
  name.unavailableIcon = undefined;
}

function clearSelection(name: Name) {
  name.lastSelectedAt = null;
  name.selectionCount = 0;
}

type Mutation<Args extends unknown[]> = ((...args: Args) => void) | ((...args: Args) => boolean);

function createNameStore(set: (recipe: (draft: NameState) => void) => void): NameStore {
  // Returning false leaves the timestamp alone for missing items and rejected picks.
  function withActiveList(edit: Mutation<[NameList]>) {
    set((draft) => {
      const list = selectActiveList(draft);
      if (list && edit(list) !== false) list.updatedAt = nowTimestamp();
    });
  }

  function withActiveName(id: string, edit: Mutation<[Name, NameList]>) {
    withActiveList((list) => {
      const name = list.names.find((entry) => entry.id === id);
      return name ? edit(name, list) : false;
    });
  }

  return {
    lists: [initialList],
    activeListId: initialList.id,

    addCycle: (cycle) =>
      withActiveList((list) => {
        list.cycles ??= [];
        list.cycles.push({ ...cycle, id: generateId() });
        list.cycles.sort(byStart);
      }),

    updateCycle: (id, updates) =>
      withActiveList((list) => updateScheduled(list.cycles, id, updates)),

    deleteCycle: (id) =>
      withActiveList((list) => {
        if (!list.cycles) return false;
        list.cycles = list.cycles.filter((cycle) => cycle.id !== id);
      }),

    addEvent: (event) =>
      withActiveList((list) => {
        list.events ??= [];
        list.events.push({ ...event, id: generateId() });
        list.events.sort(byStart);
      }),

    updateEvent: (id, updates) =>
      withActiveList((list) => updateScheduled(list.events, id, updates)),

    deleteEvent: (id) =>
      withActiveList((list) => {
        if (!list.events) return false;
        list.events = list.events.filter((event) => event.id !== id);
      }),

    addName: (value) => {
      const trimmed = value.trim().toUpperCase();
      if (!trimmed) return;
      withActiveList((list) => {
        list.names.push(createName(trimmed));
      });
    },

    deleteName: (id) =>
      withActiveList((list) => {
        list.names = list.names.filter((name) => name.id !== id);
      }),

    updateName: (id, updates) =>
      withActiveName(id, (name) => {
        Object.assign(name, updates);
      }),

    importList: (shared: ParsedSharedList) => {
      set((draft) => {
        const title = shared.title.trim().toLowerCase();
        let target = draft.lists.find((list) => list.title.trim().toLowerCase() === title);
        if (!target) {
          target = createEmptyList(shared.title, shared.description);
          draft.lists.push(target);
        }
        const names = mergeNames(target, shared);
        mergeSchedule(target, shared);
        mergeHistory(target, shared.history, names);
        target.updatedAt = nowTimestamp();
        draft.activeListId = target.id;
      });
    },

    setActiveList: (listId: string) => {
      set((draft) => {
        draft.activeListId = listId;
      });
    },

    createList: (title: string) => {
      set((draft) => {
        const newList = createEmptyList(title.trim() || 'New List');
        draft.lists.push(newList);
        draft.activeListId = newList.id;
      });
    },

    deleteList: (listId: string) => {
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

    updateListTitle: (listId: string, title: string) => {
      set((draft) => {
        const list = draft.lists.find((l) => l.id === listId);
        if (list) {
          list.title = title.trim() || 'Untitled List';
          list.updatedAt = nowTimestamp();
        }
      });
    },

    toggleNameExclusion: (id) =>
      withActiveName(id, (name) => {
        name.isExcluded = !name.isExcluded;
      }),

    setUnavailability: (id, from, until, icon) =>
      withActiveName(id, (name) => {
        name.unavailableFrom = from;
        name.unavailableUntil = until;
        name.unavailableIcon = icon;
      }),

    clearUnavailability: (id) => withActiveName(id, clearAvailability),

    clearSelections: () =>
      withActiveList((list) => {
        list.names.forEach(clearSelection);
      }),

    resetList: () =>
      withActiveList((list) => {
        for (const name of list.names) {
          clearSelection(name);
          clearAvailability(name);
          name.isExcluded = false;
        }
      }),

    bulkAddNames: (names) =>
      withActiveList((list) => {
        const validNames = filterValidNames(names.map((name) => name.toUpperCase()));
        for (const value of validNames) list.names.push(createName(value));
      }),

    selectName: (nameId, selectionMethod) =>
      withActiveName(nameId, (name, activeList) => {
        if (name.isExcluded || isUnavailableToday(name)) return false;
        const timestamp = nowTimestamp();
        name.selectionCount += 1;
        name.lastSelectedAt = timestamp;
        // A volunteer leaves the draw at once; a wheel pick leaves it later, through the auto-exclude setting
        if (selectionMethod === 'volunteer') name.isExcluded = true;

        const record: SelectionRecord = {
          id: generateId(),
          nameId,
          nameValue: name.value,
          listId: activeList.id,
          timestamp,
          selectionMethod,
        };
        activeList.history.push(record);
        activeList.history = keepLatestRecords(activeList.history);
      }),

    clearHistory: () => {
      set((draft) => {
        const activeList = selectActiveList(draft);
        if (activeList) activeList.history = [];
      });
    },

    deleteHistoryItem: (id: string) => {
      set((draft) => {
        const activeList = selectActiveList(draft);
        if (activeList) activeList.history = activeList.history.filter((item) => item.id !== id);
      });
    },
  };
}

export const useNameStore = create<NameStore>()(
  persist(immer<NameStore>(createNameStore), {
    name: 'radial-randomizer-v1-state',
    version: STORE_VERSION,
    partialize: (state): PersistedState => ({
      lists: state.lists,
      activeListId: state.activeListId,
    }),
    migrate: (persisted, version) => {
      let state = persisted as Record<string, unknown>;
      if (version < 1) state = migrateToPerListHistory(state);
      if (version < 2) state = migrateToISOTimestamps(state);
      if (version < 3) state = migrateDropEmptyFields(state);
      return state as PersistedState;
    },
  })
);

export type ActiveListSlice = Pick<NameState, 'lists' | 'activeListId'>;

export const selectActiveList = (state: ActiveListSlice): NameList | undefined =>
  state.lists.find((list) => list.id === state.activeListId);

export const selectActiveHistory = (state: ActiveListSlice): SelectionRecord[] =>
  selectActiveList(state)?.history ?? NO_HISTORY;

export const selectActiveNames = (state: ActiveListSlice): Name[] =>
  selectActiveList(state)?.names.filter((name) => !name.isExcluded) ?? [];

// The store seeds the first list with DEFAULT_NAMES; it stays a sample until the names change
export function isSampleList(list: NameList | undefined): boolean {
  if (!list || list.names.length !== DEFAULT_NAMES.length) return false;
  return list.names.every((name, index) => name.value === DEFAULT_NAMES[index]);
}
