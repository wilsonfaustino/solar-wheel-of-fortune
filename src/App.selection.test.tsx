import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import App from './App';
import { selectActiveHistory, selectActiveList, useNameStore } from './stores/useNameStore';
import { useSettingsStore } from './stores/useSettingsStore';
import type { Name } from './types/name';
import { AUTO_EXCLUDE_DELAY_MS } from './utils/autoExclude';

describe('App - Wheel Selection', () => {
  const makeName = (id: string): Name => ({
    id,
    value: id.toUpperCase(),
    isExcluded: false,
    selectionCount: 0,
    weight: 1,
    createdAt: new Date().toISOString(),
    lastSelectedAt: null,
    categoryId: null,
  });

  const waitForSelection = async () => {
    // Reduced motion ends the spin on the next animation frames
    for (let frame = 0; frame < 20; frame++) {
      if (selectActiveHistory(useNameStore.getState()).length > 0) return;
      await act(() => new Promise((resolve) => requestAnimationFrame(resolve)));
    }
  };

  // Motion caches the reduced-motion query per module, so this file keeps its own module state
  beforeEach(() => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query: string) =>
        ({
          matches: query.includes('reduce'),
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
          addListener: vi.fn(),
          removeListener: vi.fn(),
        }) as unknown as MediaQueryList
    );
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const now = new Date().toISOString();
    useNameStore.setState({
      lists: [
        {
          id: 'list',
          title: 'List',
          names: ['alice', 'bob', 'carol'].map(makeName),
          history: [],
          createdAt: now,
          updatedAt: now,
        },
      ],
      activeListId: 'list',
    });
    useSettingsStore.setState({ autoExcludeEnabled: true, clearSelectionAfterExclude: false });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  test('records the pick at once and excludes it after the delay', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /randomize selection/i }));
    await waitForSelection();

    const [record] = selectActiveHistory(useNameStore.getState());
    const pickedName = () =>
      selectActiveList(useNameStore.getState())?.names.find((name) => name.id === record.nameId);
    expect(pickedName()).toMatchObject({ selectionCount: 1, isExcluded: false });

    act(() => {
      vi.advanceTimersByTime(AUTO_EXCLUDE_DELAY_MS);
    });

    expect(pickedName()?.isExcluded).toBe(true);
  });
});
