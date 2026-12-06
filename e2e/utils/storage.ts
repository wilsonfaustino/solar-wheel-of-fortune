import { DEFAULT_NAMES } from '../../src/constants/defaults';

/** Persist key of useNameStore; zustand shallow-merges this over the default lists. */
export const NAME_STORE_KEY = 'radial-randomizer-v1-state';

export function buildSeededHistory(recordCount: number) {
  return Array.from({ length: recordCount }, (_, index) => ({
    id: `seeded-record-${index}`,
    nameId: `seeded-name-${index}`,
    nameValue: DEFAULT_NAMES[index % DEFAULT_NAMES.length],
    listId: 'seeded-list',
    timestamp: new Date(Date.now() - (recordCount - index) * 60_000).toISOString(),
    sessionId: 'seeded-session',
    spinDuration: 0,
    selectionMethod: 'wheel',
  }));
}
