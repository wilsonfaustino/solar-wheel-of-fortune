import { act, renderHook } from '@testing-library/react';
import { useMediaQuery } from './useMediaQuery';

type MediaQueryListener = () => void;

function createMatchMediaMock(matches: boolean) {
  const listeners: MediaQueryListener[] = [];
  return {
    matches,
    addEventListener: vi.fn((_event: string, listener: MediaQueryListener) => {
      listeners.push(listener);
    }),
    removeEventListener: vi.fn(),
    _triggerChange: () => {
      for (const listener of listeners) {
        listener();
      }
    },
  };
}

describe('useMediaQuery', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([true, false])('reads the initial match synchronously (%s)', (matches) => {
    const media = createMatchMediaMock(matches);
    vi.spyOn(window, 'matchMedia').mockReturnValue(media as unknown as MediaQueryList);
    const renders: boolean[] = [];
    renderHook(() => {
      renders.push(useMediaQuery('(min-width: 1024px)'));
    });
    expect(renders).toEqual([matches]);
    expect(window.matchMedia).toHaveBeenCalledWith('(min-width: 1024px)');
  });

  it('listens only to the current query and cleans up on unmount', () => {
    const desktop = createMatchMediaMock(true);
    const phone = createMatchMediaMock(false);
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) => (query === '(max-width: 639px)' ? phone : desktop) as unknown as MediaQueryList
    );
    const { result, rerender, unmount } = renderHook((query) => useMediaQuery(query), {
      initialProps: '(min-width: 1024px)',
    });
    expect(desktop.addEventListener).toHaveBeenCalledTimes(1);
    rerender('(max-width: 639px)');
    expect(desktop.removeEventListener).toHaveBeenCalledWith(
      'change',
      desktop.addEventListener.mock.calls[0][1]
    );
    expect(result.current).toBe(false);
    phone.matches = true;
    act(() => phone._triggerChange());
    expect(result.current).toBe(true);
    unmount();
    expect(phone.removeEventListener).toHaveBeenCalledWith(
      'change',
      phone.addEventListener.mock.calls[0][1]
    );
  });
});
