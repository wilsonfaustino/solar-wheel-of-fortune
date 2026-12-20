import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { sampleNames } from '../../test/test-data';
import { toLocalISODay } from '../../utils/name';
import { NameListDisplay } from './NameListDisplay';

const handlers = {
  onEdit: vi.fn(),
  onDelete: vi.fn(),
  onToggleExclude: vi.fn(),
  onVolunteer: vi.fn(),
  onSetUnavailability: vi.fn(),
  onClearUnavailability: vi.fn(),
};

describe('NameListDisplay', () => {
  it('should count unavailable names apart from active ones', () => {
    const today = toLocalISODay(new Date());
    const names = [
      { ...sampleNames[0], unavailableFrom: today, unavailableUntil: today },
      { ...sampleNames[1], unavailableFrom: today, unavailableUntil: today },
      { ...sampleNames[2], isExcluded: true },
      sampleNames[3],
      sampleNames[4],
    ];
    render(<NameListDisplay names={names} {...handlers} />);

    expect(screen.getByText('2 ACTIVE')).toBeInTheDocument();
    expect(screen.getByText('· 2 UNAVAILABLE')).toBeInTheDocument();
    expect(screen.getByText('· 1 EXCLUDED')).toBeInTheDocument();
  });

  it('should keep each count whole so the header only wraps at a separator', () => {
    const today = toLocalISODay(new Date());
    const names = [{ ...sampleNames[0], unavailableFrom: today, unavailableUntil: today }];
    render(<NameListDisplay names={names} {...handlers} />);

    expect(screen.getByText('0 ACTIVE')).toHaveClass('whitespace-nowrap');
    expect(screen.getByText('· 1 UNAVAILABLE')).toHaveClass('whitespace-nowrap');
  });

  it('should omit the unavailable count when nobody is unavailable', () => {
    render(<NameListDisplay names={sampleNames} {...handlers} />);

    expect(screen.getByTestId('name-count-header')).toHaveTextContent(/^5 ACTIVE$/);
  });

  describe('search', () => {
    const searchNames = [
      { ...sampleNames[0], value: 'Alice' },
      { ...sampleNames[1], value: 'Alberto' },
      { ...sampleNames[2], value: 'Bob', isExcluded: true },
    ];

    it('should filter names case-insensitively and show the result count', async () => {
      const user = userEvent.setup();
      render(<NameListDisplay names={searchNames} {...handlers} />);

      await user.type(screen.getByRole('searchbox', { name: /search names/i }), 'AL');

      expect(screen.getByTestId(`name-item-${searchNames[0].id}`)).toBeInTheDocument();
      expect(screen.getByTestId(`name-item-${searchNames[1].id}`)).toBeInTheDocument();
      expect(screen.queryByTestId(`name-item-${searchNames[2].id}`)).not.toBeInTheDocument();
      expect(screen.getByTestId('name-search-count')).toHaveTextContent('2 of 3 names');
    });

    it('should keep the list-wide counts while filtering', async () => {
      const user = userEvent.setup();
      render(<NameListDisplay names={searchNames} {...handlers} />);

      await user.type(screen.getByRole('searchbox', { name: /search names/i }), 'bob');

      expect(screen.getByTestId('name-count-header')).toHaveTextContent('2 ACTIVE· 1 EXCLUDED');
    });

    it('should show no count and no clear button without a query', () => {
      render(<NameListDisplay names={searchNames} {...handlers} />);

      expect(screen.getByTestId('name-search-count')).toBeEmptyDOMElement();
      expect(screen.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument();
    });

    it('should show a no-matches state and clear from it', async () => {
      const user = userEvent.setup();
      render(<NameListDisplay names={searchNames} {...handlers} />);
      const searchbox = screen.getByRole('searchbox', { name: /search names/i });

      await user.type(searchbox, 'zzz');
      const emptyState = screen.getByTestId('name-search-empty');
      expect(emptyState).toHaveTextContent('No names match "zzz"');

      await user.click(within(emptyState).getByRole('button', { name: /clear search/i }));

      expect(searchbox).toHaveValue('');
      expect(screen.getByTestId(`name-item-${searchNames[0].id}`)).toBeInTheDocument();
    });

    it('should clear with the clear button and with Escape', async () => {
      const user = userEvent.setup();
      render(<NameListDisplay names={searchNames} {...handlers} />);
      const searchbox = screen.getByRole('searchbox', { name: /search names/i });

      await user.type(searchbox, 'ali');
      await user.click(screen.getByRole('button', { name: 'Clear search' }));
      expect(searchbox).toHaveValue('');

      await user.type(searchbox, 'ali{Escape}');
      expect(searchbox).toHaveValue('');
    });
  });
});
