import { act, cleanup, fireEvent, renderHook } from '@testing-library/react';
import { useLocalDay } from './useLocalDay';

describe('useLocalDay', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 9, 2, 23, 59, 59));
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('rearms when the timer fires one millisecond before midnight', () => {
    const { result } = renderHook(useLocalDay);
    // Moving the wall clock back leaves the original timer duration unchanged.
    vi.setSystemTime(Date.now() - 1);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current).toBe('2026-10-02');
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe('2026-10-03');
  });

  it('catches up when the tab becomes visible after sleep', () => {
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    const { result } = renderHook(useLocalDay);
    vi.setSystemTime(new Date(2026, 9, 3, 8));
    fireEvent(document, new Event('visibilitychange'));
    expect(result.current).toBe('2026-10-02');
    visibility.mockReturnValue('visible');
    fireEvent(document, new Event('visibilitychange'));
    expect(result.current).toBe('2026-10-03');
    expect(vi.getTimerCount()).toBe(1);
  });

  it('refreshes on focus and removes both listeners and the timer on unmount', () => {
    const { result, unmount } = renderHook(useLocalDay);
    vi.setSystemTime(new Date(2026, 9, 4, 10));
    fireEvent(window, new Event('focus'));
    expect(result.current).toBe('2026-10-04');
    expect(vi.getTimerCount()).toBe(1);

    unmount();
    expect(vi.getTimerCount()).toBe(0);
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    fireEvent(document, new Event('visibilitychange'));
    fireEvent(window, new Event('focus'));
    expect(vi.getTimerCount()).toBe(0);
  });
});
