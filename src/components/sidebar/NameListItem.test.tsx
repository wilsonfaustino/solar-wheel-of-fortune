import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { Name } from '../../types/name';
import { formatReturnDay, toLocalISODay } from '../../utils/name';
import { TooltipProvider } from '../ui/tooltip';
import { NameListItem as NameListItemWithoutProvider } from './NameListItem';

const NameListItem = (props: ComponentProps<typeof NameListItemWithoutProvider>) => (
  <TooltipProvider delayDuration={0}>
    <NameListItemWithoutProvider {...props} />
  </TooltipProvider>
);

const mockName: Name = {
  id: 'name-1',
  value: 'ALICE',
  weight: 1,
  createdAt: new Date().toISOString(),
  lastSelectedAt: null,
  selectionCount: 0,
  isExcluded: false,
};

const defaultProps = {
  name: mockName,
  onEdit: vi.fn(),
  onDelete: vi.fn(),
  onToggleExclude: vi.fn(),
  onVolunteer: vi.fn(),
  onSetUnavailability: vi.fn(),
  onClearUnavailability: vi.fn(),
};

const openMenu = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('button', { name: /actions for alice/i }));
};

describe('NameListItem', () => {
  it('should show a persistent action menu trigger with a 44px target', () => {
    render(<NameListItem {...defaultProps} />);

    const trigger = screen.getByRole('button', { name: /actions for alice/i });
    expect(trigger).toHaveClass('size-11');
    expect(trigger.parentElement).not.toHaveClass('opacity-0');
  });

  it('should open the menu from the keyboard', async () => {
    const user = userEvent.setup();
    render(<NameListItem {...defaultProps} />);

    screen.getByRole('button', { name: /actions for alice/i }).focus();
    await user.keyboard('{Enter}');

    expect(await screen.findByRole('menuitem', { name: /volunteer/i })).toBeInTheDocument();
  });

  it('should show volunteer item for active names', async () => {
    const user = userEvent.setup();
    render(<NameListItem {...defaultProps} />);
    await openMenu(user);

    expect(screen.getByRole('menuitem', { name: /volunteer/i })).toBeInTheDocument();
  });

  it('should not show volunteer item for excluded names', async () => {
    const user = userEvent.setup();
    render(<NameListItem {...defaultProps} name={{ ...mockName, isExcluded: true }} />);
    await openMenu(user);

    expect(screen.queryByRole('menuitem', { name: /volunteer/i })).not.toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /include in spins/i })).toBeInTheDocument();
  });

  it('should call onVolunteer with name id when volunteer item selected', async () => {
    const onVolunteer = vi.fn();
    const user = userEvent.setup();
    render(<NameListItem {...defaultProps} onVolunteer={onVolunteer} />);
    await openMenu(user);

    await user.click(screen.getByRole('menuitem', { name: /volunteer/i }));

    expect(onVolunteer).toHaveBeenCalledWith(mockName.id);
  });

  it('should call onToggleExclude from the menu', async () => {
    const onToggleExclude = vi.fn();
    const user = userEvent.setup();
    render(<NameListItem {...defaultProps} onToggleExclude={onToggleExclude} />);
    await openMenu(user);

    await user.click(screen.getByRole('menuitem', { name: /exclude from spins/i }));

    expect(onToggleExclude).toHaveBeenCalledWith(mockName.id);
  });

  it('should call onDelete from the menu', async () => {
    const onDelete = vi.fn();
    const user = userEvent.setup();
    render(<NameListItem {...defaultProps} onDelete={onDelete} />);
    await openMenu(user);

    await user.click(screen.getByRole('menuitem', { name: /delete/i }));

    expect(onDelete).toHaveBeenCalledWith(mockName.id);
  });

  it('should enter edit mode from the menu and save with Enter', async () => {
    const onEdit = vi.fn();
    const user = userEvent.setup();
    render(<NameListItem {...defaultProps} onEdit={onEdit} />);
    await openMenu(user);

    await user.click(screen.getByRole('menuitem', { name: /edit/i }));
    const input = screen.getByRole('textbox');
    expect(input).toHaveFocus();
    await user.clear(input);
    await user.type(input, 'BOB{Enter}');

    expect(onEdit).toHaveBeenCalledWith(mockName.id, 'BOB');
  });

  it('should keep a long name fully visible', () => {
    const longValue = 'ALEXANDRA MARIA CONSTANTINOPOLITANOS-VANDERBILT THE THIRD';
    render(<NameListItem {...defaultProps} name={{ ...mockName, value: longValue }} />);

    const label = screen.getByText(longValue);
    expect(label).not.toHaveClass('truncate');
    expect(label).toHaveClass('break-words');
  });

  describe('unavailability', () => {
    beforeAll(async () => {
      // Load the calendar dependency before timing user interactions.
      await import('./UnavailabilityDialog');
    });

    const today = toLocalISODay(new Date());
    const unavailableName: Name = { ...mockName, unavailableFrom: today, unavailableUntil: today };

    it('should open the availability dialog from the row icon', async () => {
      const user = userEvent.setup();
      render(<NameListItem {...defaultProps} />);

      await openMenu(user);
      await user.click(screen.getByRole('menuitem', { name: /set availability/i }));

      expect(
        await screen.findByRole('dialog', { name: /alice availability/i })
      ).toBeInTheDocument();
    });

    it('should call onSetUnavailability with the name id and range', async () => {
      const onSetUnavailability = vi.fn();
      const user = userEvent.setup();
      render(<NameListItem {...defaultProps} onSetUnavailability={onSetUnavailability} />);

      await openMenu(user);
      await user.click(screen.getByRole('menuitem', { name: /set availability/i }));
      await user.click(await screen.findByRole('button', { name: /today only/i }));

      expect(onSetUnavailability).toHaveBeenCalledWith(mockName.id, today, today, undefined);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('should call onClearUnavailability with the name id', async () => {
      const onClearUnavailability = vi.fn();
      const user = userEvent.setup();
      render(
        <NameListItem
          {...defaultProps}
          name={unavailableName}
          onClearUnavailability={onClearUnavailability}
        />
      );

      await openMenu(user);
      await user.click(screen.getByRole('menuitem', { name: /set availability/i }));
      await user.click(await screen.findByRole('button', { name: /mark available/i }));

      expect(onClearUnavailability).toHaveBeenCalledWith(mockName.id);
    });

    it('should show BACK TOMORROW when the range ends today', () => {
      render(<NameListItem {...defaultProps} name={unavailableName} />);

      expect(screen.getByText('BACK TOMORROW')).toBeInTheDocument();
    });

    it('should show the return day when the range ends later', () => {
      const laterDay = new Date();
      laterDay.setDate(laterDay.getDate() + 3);
      const laterISO = toLocalISODay(laterDay);
      render(
        <NameListItem
          {...defaultProps}
          name={{ ...mockName, unavailableFrom: today, unavailableUntil: laterISO }}
        />
      );

      expect(screen.getByText(`BACK ${formatReturnDay(laterISO)} · 4 DAYS`)).toBeInTheDocument();
    });

    it('should show the total day count for a multi-day range', () => {
      const laterDay = new Date();
      laterDay.setDate(laterDay.getDate() + 4);
      render(
        <NameListItem
          {...defaultProps}
          name={{ ...mockName, unavailableFrom: today, unavailableUntil: toLocalISODay(laterDay) }}
        />
      );

      expect(screen.getByText(/· 5 DAYS$/)).toBeInTheDocument();
    });

    it('should not show a day count for a single day', () => {
      render(<NameListItem {...defaultProps} name={unavailableName} />);

      expect(screen.queryByText(/DAYS/)).not.toBeInTheDocument();
    });

    it('should show the icon and open its tooltip on hover', async () => {
      const user = userEvent.setup();
      render(
        <NameListItem
          {...defaultProps}
          name={{ ...unavailableName, unavailableIcon: 'vacation' }}
        />
      );

      await user.hover(screen.getByRole('img', { name: 'VACATION' }));

      expect(await screen.findByRole('tooltip')).toHaveTextContent('VACATION');
    });

    it('should not make the row icon focusable', () => {
      render(
        <NameListItem
          {...defaultProps}
          name={{ ...unavailableName, unavailableIcon: 'vacation' }}
        />
      );

      expect(screen.getByRole('img', { name: 'VACATION' })).not.toHaveAttribute('tabindex');
    });

    it('should show no icon when none is set', () => {
      render(<NameListItem {...defaultProps} name={unavailableName} />);

      expect(screen.queryByRole('img')).not.toBeInTheDocument();
    });

    it('should show no icon and not crash for an unknown icon id', () => {
      const unknownIconName = {
        ...unavailableName,
        unavailableIcon: 'teleport',
      } as unknown as Name;
      render(<NameListItem {...defaultProps} name={unknownIconName} />);

      expect(screen.queryByRole('img')).not.toBeInTheDocument();
      expect(screen.getByText('BACK TOMORROW')).toBeInTheDocument();
    });

    it('should enter edit mode on double-click of the name', async () => {
      const user = userEvent.setup();
      render(
        <NameListItem
          {...defaultProps}
          name={{ ...unavailableName, unavailableIcon: 'vacation' }}
        />
      );

      await user.dblClick(screen.getByText('ALICE'));

      expect(screen.getByRole('textbox')).toHaveValue('ALICE');
    });

    it('should not show a badge for a future range', () => {
      const futureDay = new Date();
      futureDay.setDate(futureDay.getDate() + 3);
      const futureISO = toLocalISODay(futureDay);
      render(
        <NameListItem
          {...defaultProps}
          name={{ ...mockName, unavailableFrom: futureISO, unavailableUntil: futureISO }}
        />
      );

      expect(screen.queryByText(/^BACK /)).not.toBeInTheDocument();
      expect(screen.getByTestId('name-item-name-1')).toHaveClass('opacity-100');
    });

    it('should grey out an unavailable name and hide the volunteer item', async () => {
      const user = userEvent.setup();
      render(<NameListItem {...defaultProps} name={unavailableName} />);

      expect(screen.getByTestId('name-item-name-1')).toHaveClass('opacity-50');
      await openMenu(user);
      expect(screen.queryByRole('menuitem', { name: /volunteer/i })).not.toBeInTheDocument();
    });
  });
});
