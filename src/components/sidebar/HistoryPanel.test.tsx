import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useNameStore } from '../../stores/useNameStore';
import type { Name } from '../../types/name';
import { HistoryPanel } from './HistoryPanel';

const seededNames: Name[] = ['ALICE', 'BOB'].map((value, index) => ({
  id: `name-${index + 1}`,
  value,
  weight: 1,
  createdAt: new Date(),
  lastSelectedAt: null,
  selectionCount: 0,
  isExcluded: false,
  categoryId: null,
}));

describe('HistoryPanel', () => {
  beforeEach(() => {
    localStorage.clear();
    useNameStore.setState({
      lists: [
        {
          history: [],
          id: 'list-1',
          title: 'Test List',
          names: seededNames,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
      activeListId: 'list-1',
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should display empty state when no history', () => {
    render(<HistoryPanel />);

    expect(screen.getByText(/spin the wheel to record selections/i)).toBeInTheDocument();
  });

  it('should display history records', () => {
    const store = useNameStore.getState();
    store.selectName('name-1', 'wheel');
    store.selectName('name-2', 'wheel');

    render(<HistoryPanel />);

    expect(screen.getByText('ALICE')).toBeInTheDocument();
    expect(screen.getByText('BOB')).toBeInTheDocument();
  });

  it('should display total and unique count', () => {
    const store = useNameStore.getState();
    store.selectName('name-1', 'wheel');
    store.selectName('name-2', 'wheel');

    render(<HistoryPanel />);

    expect(screen.getByText(/2 total • 2 unique/)).toBeInTheDocument();
  });

  it('should display history in reverse order (newest first)', () => {
    const store = useNameStore.getState();
    store.selectName('name-1', 'wheel');
    store.selectName('name-2', 'wheel');

    render(<HistoryPanel />);

    const names = screen.getAllByText(/ALICE|BOB/);
    expect(names[0].textContent).toBe('BOB');
  });

  it('should delete a history item when delete button clicked', async () => {
    const store = useNameStore.getState();
    store.selectName('name-1', 'wheel');
    store.selectName('name-2', 'wheel');

    const { rerender } = render(<HistoryPanel />);

    const deleteButtons = screen.getAllByRole('button', { name: /delete/i });
    const user = userEvent.setup();

    await user.click(deleteButtons[0]);

    rerender(<HistoryPanel />);

    expect(screen.queryByText('BOB')).not.toBeInTheDocument();
    expect(screen.getByText('ALICE')).toBeInTheDocument();
  });

  it('should show confirmation dialog when clear button clicked', async () => {
    const store = useNameStore.getState();
    store.selectName('name-1', 'wheel');
    store.selectName('name-2', 'wheel');

    render(<HistoryPanel />);

    const user = userEvent.setup();
    const clearButton = screen.getByRole('button', { name: /clear list history/i });

    await user.click(clearButton);

    expect(screen.getByText('Clear List History?')).toBeInTheDocument();
    expect(screen.getByText(/history of the active list/i)).toBeInTheDocument();
  });

  it('should clear all history when confirmation is accepted', async () => {
    const store = useNameStore.getState();
    store.selectName('name-1', 'wheel');
    store.selectName('name-2', 'wheel');

    render(<HistoryPanel />);

    const user = userEvent.setup();
    const clearButton = screen.getByRole('button', { name: /clear list history/i });

    await user.click(clearButton);

    const confirmButton = screen.getByRole('button', { name: /^clear history$/i });
    await user.click(confirmButton);

    expect(screen.getByText(/spin the wheel to record selections/i)).toBeInTheDocument();
  });

  it('should not clear history if user cancels confirmation', async () => {
    const store = useNameStore.getState();
    store.selectName('name-1', 'wheel');
    store.selectName('name-2', 'wheel');

    render(<HistoryPanel />);

    const user = userEvent.setup();
    const clearButton = screen.getByRole('button', { name: /clear list history/i });

    await user.click(clearButton);

    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    await user.click(cancelButton);

    expect(screen.getByText('ALICE')).toBeInTheDocument();
    expect(screen.getByText('BOB')).toBeInTheDocument();
  });

  it('should show only the active list records and counts', () => {
    useNameStore.getState().selectName('name-1', 'wheel');
    useNameStore.getState().createList('Other');
    useNameStore.getState().addName('Zoe');
    const otherList = useNameStore.getState().lists[1];
    useNameStore.getState().selectName(otherList.names[0].id, 'wheel');
    useNameStore.getState().selectName(otherList.names[0].id, 'wheel');

    render(<HistoryPanel />);

    expect(screen.getByText(/2 total • 1 unique/)).toBeInTheDocument();
    expect(screen.getAllByText('ZOE')).toHaveLength(2);
    expect(screen.queryByText('ALICE')).not.toBeInTheDocument();
  });

  it('should display "History" heading', () => {
    render(<HistoryPanel />);

    expect(screen.getByRole('heading', { name: /history/i })).toBeInTheDocument();
  });
});
