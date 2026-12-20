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
  });

  const waitForSelection = async (expected = 1) => {
    // Reduced motion ends the spin on the next animation frames
    for (let frame = 0; frame < 20; frame++) {
      if (selectActiveHistory(useNameStore.getState()).length >= expected) return;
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
    fireEvent.click(screen.getByRole('button', { name: /^spin$/i }));
    await waitForSelection();

    const [record] = selectActiveHistory(useNameStore.getState());
    const pickedName = () =>
      selectActiveList(useNameStore.getState())?.names.find((name) => name.id === record.nameId);
    expect(pickedName()).toMatchObject({ selectionCount: 1, isExcluded: false });

    act(() => {
      vi.advanceTimersByTime(AUTO_EXCLUDE_DELAY_MS);
    });

    expect(pickedName()?.isExcluded).toBe(true);
    expect(screen.getByTestId('wheel-result')).toHaveTextContent(record.nameValue);
    expect(document.querySelector('#names-container text[font-weight="600"]')).toBeNull();
    act(() => {
      useNameStore.getState().createList('New team');
    });
    expect(screen.queryByTestId('wheel-result')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add names' })).toBeEnabled();
  });

  test('an immediate second spin cannot redraw the pending exclusion', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Spin' }));
    await waitForSelection();
    fireEvent.click(screen.getByRole('button', { name: 'Spin again' }));
    await waitForSelection(2);
    const [first, second] = selectActiveHistory(useNameStore.getState());
    expect(second.nameId).not.toBe(first.nameId);
    expect(
      selectActiveList(useNameStore.getState())?.names.find((n) => n.id === first.nameId)
        ?.isExcluded
    ).toBe(true);
    expect(screen.getByTestId('wheel-result')).toHaveTextContent(second.nameValue);
  });
});
