import { DEFAULT_NAMES } from '../../src/constants/defaults';
import { toLocalIsoDay } from './dates';

/** Persist key of useNameStore; zustand shallow-merges this over the default lists. */
export const NAME_STORE_KEY = 'radial-randomizer-v1-state';
export const NAME_STORE_VERSION = 2;

const SEEDED_LIST_ID = 'seeded-list';

/**
 * One list of the default names whose history holds `recordCount` records, oldest first.
 * Names in `unavailableToday` are unavailable for today only.
 */
export function buildSeededState(recordCount: number, unavailableToday: readonly string[] = []) {
  const createdAt = new Date().toISOString();
  const today = toLocalIsoDay(new Date());
  const names = DEFAULT_NAMES.map((value, index) => ({
    id: `seeded-name-${index}`,
    value,
    weight: 1,
    createdAt,
    lastSelectedAt: null,
    selectionCount: 0,
    isExcluded: false,
    categoryId: null,
    ...(unavailableToday.includes(value) && { unavailableFrom: today, unavailableUntil: today }),
  }));
  const history = Array.from({ length: recordCount }, (_, index) => ({
    id: `seeded-record-${index}`,
    nameId: names[index % names.length].id,
    nameValue: names[index % names.length].value,
    listId: SEEDED_LIST_ID,
    timestamp: new Date(Date.now() - (recordCount - index) * 60_000).toISOString(),
    sessionId: 'seeded-session',
    spinDuration: 0,
    selectionMethod: 'wheel',
  }));
  return {
    lists: [
      {
        id: SEEDED_LIST_ID,
        title: 'Default List',
        names,
        history,
        createdAt,
        updatedAt: createdAt,
      },
    ],
    activeListId: SEEDED_LIST_ID,
  };
}
