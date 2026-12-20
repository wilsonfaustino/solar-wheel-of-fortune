import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useNameStore } from '../stores/useNameStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import type { Name } from '../types/name';
import { AUTO_EXCLUDE_DELAY_MS, scheduleAutoExclude } from './autoExclude';
import { toLocalISODay } from './name';

const makeName = (id: string, isExcluded = false): Name => ({
  id,
  value: id.toUpperCase(),
  isExcluded,
  selectionCount: 0,
  weight: 1,
  createdAt: new Date().toISOString(),
  lastSelectedAt: null,
});

const seedNames = (names: Name[]) => {
  const now = new Date().toISOString();
  useNameStore.setState({
    lists: [{ id: 'list', title: 'List', names, history: [], createdAt: now, updatedAt: now }],
    activeListId: 'list',
  });
};

const isExcluded = (nameId: string) =>
  useNameStore.getState().lists[0].names.find((name) => name.id === nameId)?.isExcluded;

describe('scheduleAutoExclude', () => {
  const clearSelection = vi.fn();

  beforeEach(() => {
    vi.useFakeTimers();
    clearSelection.mockReset();
    useSettingsStore.setState({ autoExcludeEnabled: true, clearSelectionAfterExclude: false });
    seedNames([makeName('alice'), makeName('bob'), makeName('carol')]);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('should exclude the name only after the delay', () => {
    scheduleAutoExclude('alice', clearSelection);

    vi.advanceTimersByTime(AUTO_EXCLUDE_DELAY_MS - 1);
    expect(isExcluded('alice')).toBe(false);

    vi.advanceTimersByTime(1);
    expect(isExcluded('alice')).toBe(true);
  });

  it('can finish exclusion before a new spin without firing the timer twice', () => {
    const finish = scheduleAutoExclude('alice', clearSelection);
    finish?.();
    expect(isExcluded('alice')).toBe(true);
    useNameStore.getState().toggleNameExclusion('alice');
    vi.advanceTimersByTime(AUTO_EXCLUDE_DELAY_MS);
    expect(isExcluded('alice')).toBe(false);
  });

  it('does not exclude a pick from before a round reset', () => {
    useNameStore.getState().selectName('alice', 'wheel');
    scheduleAutoExclude('alice', clearSelection);
    useNameStore.getState().resetList();
    vi.advanceTimersByTime(AUTO_EXCLUDE_DELAY_MS);
    expect(isExcluded('alice')).toBe(false);
  });

  it('should do nothing when the setting is off', () => {
    useSettingsStore.setState({ autoExcludeEnabled: false });

    scheduleAutoExclude('alice', clearSelection);
    vi.advanceTimersByTime(AUTO_EXCLUDE_DELAY_MS);

    expect(isExcluded('alice')).toBe(false);
  });

  it('should read the setting when scheduled, not when the timer fires', () => {
    scheduleAutoExclude('alice', clearSelection);
    useSettingsStore.setState({ autoExcludeEnabled: false });
    vi.advanceTimersByTime(AUTO_EXCLUDE_DELAY_MS);

    expect(isExcluded('alice')).toBe(true);
  });

  it('should keep the last selectable name', () => {
    seedNames([makeName('alice'), makeName('bob', true)]);

    scheduleAutoExclude('alice', clearSelection);
    vi.advanceTimersByTime(AUTO_EXCLUDE_DELAY_MS);

    expect(isExcluded('alice')).toBe(false);
  });

  it('should keep the last name that is available today', () => {
    const today = toLocalISODay(new Date());
    useNameStore.getState().setUnavailability('bob', today, today);
    useNameStore.getState().setUnavailability('carol', today, today);

    scheduleAutoExclude('alice', clearSelection);
    vi.advanceTimersByTime(AUTO_EXCLUDE_DELAY_MS);

    expect(isExcluded('alice')).toBe(false);
  });

  it('should keep the name excluded when it is picked twice before the first timer fires', () => {
    scheduleAutoExclude('alice', clearSelection);
    vi.advanceTimersByTime(AUTO_EXCLUDE_DELAY_MS / 2);
    scheduleAutoExclude('alice', clearSelection);

    vi.advanceTimersByTime(AUTO_EXCLUDE_DELAY_MS / 2);
    expect(isExcluded('alice')).toBe(true);

    vi.advanceTimersByTime(AUTO_EXCLUDE_DELAY_MS / 2);
    expect(isExcluded('alice')).toBe(true);
  });

  it('should exclude two different names on their own deadlines', () => {
    scheduleAutoExclude('alice', clearSelection);
    vi.advanceTimersByTime(AUTO_EXCLUDE_DELAY_MS / 2);
    scheduleAutoExclude('bob', clearSelection);

    vi.advanceTimersByTime(AUTO_EXCLUDE_DELAY_MS / 2);
    expect(isExcluded('alice')).toBe(true);
    expect(isExcluded('bob')).toBe(false);

    vi.advanceTimersByTime(AUTO_EXCLUDE_DELAY_MS / 2);
    expect(isExcluded('bob')).toBe(true);
  });

  it('should clear the wheel selection only when that setting is on', () => {
    scheduleAutoExclude('alice', clearSelection);
    vi.advanceTimersByTime(AUTO_EXCLUDE_DELAY_MS);
    expect(clearSelection).not.toHaveBeenCalled();

    useSettingsStore.setState({ clearSelectionAfterExclude: true });
    scheduleAutoExclude('bob', clearSelection);
    vi.advanceTimersByTime(AUTO_EXCLUDE_DELAY_MS);
    expect(clearSelection).toHaveBeenCalledOnce();
  });
});
