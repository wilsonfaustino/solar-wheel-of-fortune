import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useNameStore } from '../../stores/useNameStore';
import { CycleWidget } from './CycleWidget';

function seedCycle(cooldownWeeks = 2, end = '2026-10-02') {
  const state = useNameStore.getState();
  const listId = state.activeListId as string;
  useNameStore.setState((current) => ({
    lists: current.lists.map((list) =>
      list.id === listId
        ? {
            ...list,
            cycles: [
              {
                id: 'c1',
                name: 'Cycle 1',
                start: '2026-08-11',
                end,
                cooldownWeeks,
              },
              {
                id: 'c2',
                name: 'Cycle 2',
                start: '2026-10-05',
                end: '2026-11-06',
                cooldownWeeks: 1,
              },
            ],
          }
        : list
    ),
  }));
}

describe('CycleWidget', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    useNameStore.setState((current) => ({
      lists: current.lists.map((list) => ({ ...list, cycles: [], events: [] })),
    }));
  });

  it('keeps the scrolled week in view after a name is picked', () => {
    vi.setSystemTime(new Date(2026, 7, 25, 12));
    seedCycle();
    render(<CycleWidget />);
    const grid = screen.getByLabelText('Cycle weekday grid');
    grid.scrollTop = 40;
    const state = useNameStore.getState();
    act(() => state.selectName(state.lists[0].names[0].id, 'wheel'));
    expect(grid.scrollTop).toBe(40);
  });

  it('renders nothing outside any cycle', () => {
    vi.setSystemTime(new Date('2026-08-01T12:00:00Z'));
    seedCycle();
    const { container } = render(<CycleWidget />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows week, percent and both countdowns during the build phase', () => {
    vi.setSystemTime(new Date('2026-08-25T12:00:00Z'));
    seedCycle();
    render(<CycleWidget />);

    expect(screen.getByText('IN CYCLE')).toBeInTheDocument();
    expect(screen.getByText('WEEK 3')).toBeInTheDocument();
    expect(screen.getByText('TO COOLDOWN')).toBeInTheDocument();
    expect(screen.getByText('25 DAYS')).toBeInTheDocument();
    expect(screen.getByText('TO CYCLE END')).toBeInTheDocument();
    expect(screen.getByText('38 DAYS')).toBeInTheDocument();
  });

  it('counts from the local day late in the evening, when UTC is already tomorrow', () => {
    const originalTimeZone = process.env.TZ;
    process.env.TZ = 'America/Sao_Paulo';
    try {
      vi.setSystemTime(new Date('2026-08-25T23:30:00-03:00'));
      seedCycle();
      render(<CycleWidget />);

      expect(screen.getByText('38 DAYS')).toBeInTheDocument();
    } finally {
      process.env.TZ = originalTimeZone;
    }
  });

  it('shows the cooldown state and the next cycle countdown', () => {
    vi.setSystemTime(new Date('2026-09-30T12:00:00Z'));
    seedCycle();
    render(<CycleWidget />);

    expect(screen.getByText('COOLDOWN')).toBeInTheDocument();
    expect(screen.getByText('DAY 12')).toBeInTheDocument();
    expect(screen.getByText('COOLDOWN LEFT')).toBeInTheDocument();
    expect(screen.getByText('STARTS IN 5 DAYS')).toBeInTheDocument();
  });

  it('splits the bar into one gapped block per week', () => {
    vi.setSystemTime(new Date('2026-08-25T12:00:00Z'));
    seedCycle();
    render(<CycleWidget />);

    expect(screen.getAllByTestId('cycle-week-block')).toHaveLength(8);
    expect(screen.getAllByTestId('cycle-week-label').map((label) => label.textContent)).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
    ]);
  });

  it('draws the current week 50% wider and taller than the others', () => {
    vi.setSystemTime(new Date('2026-08-25T12:00:00Z'));
    seedCycle();
    render(<CycleWidget />);

    const blocks = screen.getAllByTestId('cycle-week-block');
    const labels = screen.getAllByTestId('cycle-week-label');
    expect(blocks[2]).toHaveStyle({ flexGrow: '7.5' });
    expect(labels[2]).toHaveStyle({ flexGrow: '7.5' });
    expect(blocks[2].className).toContain('h-3.75');
    expect(blocks[1]).toHaveStyle({ flexGrow: '5' });
    expect(blocks[1].className).toContain('h-2.5');
  });

  it('shifts event bands to match the wider current week', () => {
    vi.setSystemTime(new Date('2026-08-25T12:00:00Z'));
    seedCycle();
    useNameStore.setState((current) => ({
      lists: current.lists.map((list) => ({
        ...list,
        events: [{ id: 'e1', name: 'Launch Day', start: '2026-09-01', end: '2026-09-03' }],
      })),
    }));
    render(<CycleWidget />);

    // Weeks hold 4,5,5,... weekdays and week 3 counts 1.5x, so the bar spans 41.5 weekday units.
    // The event starts after 15 weekdays (17.5 units) and covers 3 weekdays.
    const band = screen.getByTestId('cycle-event-band');
    expect(Number.parseFloat(band.style.left)).toBeCloseTo((17.5 / 41.5) * 100);
    expect(Number.parseFloat(band.style.width)).toBeCloseTo((3 / 41.5) * 100);
  });

  it('keeps a whole-week cooldown on its own blocks', () => {
    vi.setSystemTime(new Date('2026-08-25T12:00:00Z'));
    seedCycle();
    render(<CycleWidget />);

    // 10 cooldown weekdays land on exactly the last two calendar weeks, so nothing is split.
    const blocks = screen.getAllByTestId('cycle-week-block');
    expect(blocks.map((block) => block.children.length)).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);
  });

  it('cuts a mid-week cooldown boundary inside the block it falls in', () => {
    vi.setSystemTime(new Date('2026-08-25T12:00:00Z'));
    // Ending on a Wednesday puts the cooldown start on the Thursday before, mid calendar week.
    seedCycle(1, '2026-09-30');
    render(<CycleWidget />);

    const blocks = screen.getAllByTestId('cycle-week-block');
    expect(blocks[6].children).toHaveLength(2);
    expect(blocks[7].children).toHaveLength(1);
  });

  it('counts elapsed weekdays rather than calendar days', () => {
    vi.setSystemTime(new Date('2026-08-25T12:00:00Z'));
    seedCycle();
    render(<CycleWidget />);

    expect(screen.getByTestId('cycle-weekday-count')).toHaveTextContent('11 / 39');
  });

  it('holds the weekday count steady across a weekend', () => {
    vi.setSystemTime(new Date('2026-08-21T12:00:00Z'));
    seedCycle();
    const { unmount } = render(<CycleWidget />);
    expect(screen.getByTestId('cycle-weekday-count')).toHaveTextContent('9 / 39');
    unmount();

    vi.setSystemTime(new Date('2026-08-23T12:00:00Z'));
    render(<CycleWidget />);
    expect(screen.getByTestId('cycle-weekday-count')).toHaveTextContent('9 / 39');
  });

  it('renders a band for each event overlapping the active cycle', () => {
    vi.setSystemTime(new Date('2026-08-25T12:00:00Z'));
    seedCycle();
    useNameStore.setState((current) => ({
      lists: current.lists.map((list) => ({
        ...list,
        events: [
          { id: 'e1', name: 'Launch Day', start: '2026-09-01', end: '2026-09-03' },
          { id: 'e2', name: 'Off cycle', start: '2027-01-01', end: '2027-01-02' },
        ],
      })),
    }));

    render(<CycleWidget />);

    const bands = screen.getAllByTestId('cycle-event-band');
    expect(bands).toHaveLength(1);
    expect(bands[0]).toHaveAttribute('aria-label', 'Launch Day');
  });
  it('opens a tooltip with the event dates and weekday span on focus', () => {
    vi.setSystemTime(new Date('2026-09-01T12:00:00Z'));
    seedCycle();
    useNameStore.setState((current) => ({
      lists: current.lists.map((list) => ({
        ...list,
        events: [
          { id: 'e1', name: 'Launch Day', start: '2026-09-01', end: '2026-09-03', isHoliday: true },
        ],
      })),
    }));

    render(<CycleWidget />);
    fireEvent.focus(screen.getByTestId('cycle-event-band'));

    const tooltip = screen.getByRole('tooltip');
    expect(tooltip).toHaveTextContent('LAUNCH DAY');
    expect(tooltip).toHaveTextContent('HOLIDAY');
    expect(tooltip).toHaveTextContent('2026-09-01');
    expect(tooltip).toHaveTextContent('2026-09-03');
    expect(tooltip).toHaveTextContent('3 WEEKDAYS');
  });
  it('labels a weekend-only event as weekend only and a clipped one as in cycle', () => {
    vi.setSystemTime(new Date('2026-09-01T12:00:00Z'));
    seedCycle();
    useNameStore.setState((current) => ({
      lists: current.lists.map((list) => ({
        ...list,
        events: [
          { id: 'e1', name: 'Weekend Only', start: '2026-09-05', end: '2026-09-06' },
          { id: 'e2', name: 'Spills Over', start: '2026-08-01', end: '2026-09-04' },
        ],
      })),
    }));

    render(<CycleWidget />);
    const bands = screen.getAllByTestId('cycle-event-band');

    fireEvent.focus(bands[0]);
    expect(screen.getByRole('tooltip')).toHaveTextContent('WEEKEND ONLY');

    fireEvent.blur(bands[0]);
    fireEvent.focus(bands[1]);
    expect(screen.getByRole('tooltip')).toHaveTextContent('WEEKDAYS IN CYCLE');
  });
  it('grays out a holiday band and keeps a normal event accented', () => {
    vi.setSystemTime(new Date('2026-09-01T12:00:00Z'));
    seedCycle();
    useNameStore.setState((current) => ({
      lists: current.lists.map((list) => ({
        ...list,
        events: [
          { id: 'e1', name: 'Launch Day', start: '2026-09-01', end: '2026-09-03' },
          {
            id: 'e2',
            name: 'Independence',
            start: '2026-09-07',
            end: '2026-09-07',
            isHoliday: true,
          },
        ],
      })),
    }));

    render(<CycleWidget />);

    const [launch, holiday] = screen.getAllByTestId('cycle-event-band');
    expect(launch).toHaveAttribute('data-holiday', 'false');
    expect(launch.className).toContain('border-accent');
    expect(holiday).toHaveAttribute('data-holiday', 'true');
    expect(holiday.className).toContain('border-dashed');
  });

  describe('weekday grid', () => {
    const dayCells = () => screen.getAllByTestId('cycle-day-cell');
    const cellFor = (label: string) =>
      dayCells().find((cell) => cell.getAttribute('aria-label')?.startsWith(`${label},`));

    it('shows one labelled row per calendar week, short where the cycle starts mid-week', () => {
      vi.setSystemTime(new Date('2026-08-25T12:00:00Z'));
      seedCycle();
      render(<CycleWidget />);

      const grid = screen.getByTestId('cycle-day-grid');
      const rowLabels = within(grid).getAllByRole('rowheader');
      expect(rowLabels.map((label) => label.textContent)).toEqual([
        'W1',
        'W2',
        'W3',
        'W4',
        'W5',
        'W6',
        'W7',
        'W8',
      ]);
      expect(rowLabels[2].className).toContain('text-accent');
      expect(rowLabels[1].className).not.toContain('text-accent');

      // AUG 11 is a Tuesday, so the first row leaves the Monday slot empty.
      const firstRow = rowLabels[0].closest('tr') as HTMLElement;
      expect(within(firstRow).getAllByTestId('cycle-day-cell')).toHaveLength(4);
      expect(dayCells()).toHaveLength(39);
    });

    it('marks past weekdays done, today, and the rest upcoming', () => {
      vi.setSystemTime(new Date('2026-08-25T12:00:00Z'));
      seedCycle();
      render(<CycleWidget />);

      const progress = dayCells().map((cell) => cell.getAttribute('data-progress'));
      expect(progress.filter((value) => value === 'done')).toHaveLength(10);
      expect(progress.filter((value) => value === 'upcoming')).toHaveLength(28);
      expect(cellFor('Tue Aug 25')).toHaveAttribute('data-progress', 'today');
      expect(cellFor('Tue Aug 25')).toHaveAttribute('aria-label', 'Tue Aug 25, today');
      expect(cellFor('Tue Aug 25')).toHaveTextContent('25');
    });

    it('flags the cooldown weekdays', () => {
      vi.setSystemTime(new Date('2026-08-25T12:00:00Z'));
      seedCycle();
      render(<CycleWidget />);

      const cooldownCells = dayCells().filter(
        (cell) => cell.getAttribute('data-cooldown') === 'true'
      );
      expect(cooldownCells).toHaveLength(10);
      expect(cellFor('Fri Sep 18')).toHaveAttribute('data-cooldown', 'false');
      expect(cellFor('Mon Sep 21')).toHaveAttribute('aria-label', 'Mon Sep 21, upcoming, cooldown');
    });

    it('keeps the grid in the cooldown phase with today inside the cooldown', () => {
      vi.setSystemTime(new Date('2026-09-24T12:00:00Z'));
      seedCycle();
      render(<CycleWidget />);

      expect(screen.getByText('COOLDOWN')).toBeInTheDocument();
      expect(cellFor('Thu Sep 24')).toHaveAttribute('aria-label', 'Thu Sep 24, today, cooldown');
    });

    it('marks event and holiday days and names them', () => {
      vi.setSystemTime(new Date('2026-09-01T12:00:00Z'));
      seedCycle();
      useNameStore.setState((current) => ({
        lists: current.lists.map((list) => ({
          ...list,
          events: [
            { id: 'e1', name: 'Launch Day', start: '2026-09-01', end: '2026-09-03' },
            {
              id: 'e2',
              name: 'Independence',
              start: '2026-09-03',
              end: '2026-09-07',
              isHoliday: true,
            },
          ],
        })),
      }));
      render(<CycleWidget />);

      expect(cellFor('Tue Sep 1')).toHaveAttribute('data-event', 'event');
      expect(cellFor('Tue Sep 1')).toHaveAttribute(
        'aria-label',
        'Tue Sep 1, today, event: Launch Day'
      );
      expect(cellFor('Tue Sep 1')).toHaveAttribute('title', 'Launch Day');
      expect(cellFor('Thu Sep 3')).toHaveAttribute('data-event', 'holiday');
      expect(cellFor('Thu Sep 3')).toHaveAttribute(
        'aria-label',
        'Thu Sep 3, upcoming, holiday: Launch Day, Independence'
      );
      expect(cellFor('Mon Sep 7')).toHaveAttribute('data-event', 'holiday');
      expect(cellFor('Tue Sep 8')).toHaveAttribute('data-event', 'none');
      expect(cellFor('Tue Sep 8')).not.toHaveAttribute('title');
    });

    it('puts today on the local day late in the evening, when UTC is already tomorrow', () => {
      const originalTimeZone = process.env.TZ;
      process.env.TZ = 'America/Sao_Paulo';
      try {
        vi.setSystemTime(new Date('2026-08-25T23:30:00-03:00'));
        seedCycle();
        render(<CycleWidget />);

        expect(cellFor('Tue Aug 25')).toHaveAttribute('data-progress', 'today');
        expect(screen.getByText('WEEK 3')).toBeInTheDocument();
      } finally {
        process.env.TZ = originalTimeZone;
      }
    });

    it('keeps Space inside the focused grid so it scrolls instead of spinning the wheel', () => {
      vi.setSystemTime(new Date('2026-08-25T12:00:00Z'));
      seedCycle();
      render(<CycleWidget />);
      const windowKeydown = vi.fn();
      globalThis.addEventListener('keydown', windowKeydown);

      const gridRegion = screen.getByRole('region', { name: 'Cycle weekday grid' });
      fireEvent.keyDown(gridRegion, { code: 'Space', key: ' ' });
      fireEvent.keyDown(gridRegion, { code: 'ArrowDown', key: 'ArrowDown' });
      globalThis.removeEventListener('keydown', windowKeydown);

      expect(gridRegion).toHaveAttribute('tabindex', '0');
      expect(windowKeydown).toHaveBeenCalledTimes(1);
      expect(windowKeydown.mock.calls[0][0].code).toBe('ArrowDown');
    });
  });
});
