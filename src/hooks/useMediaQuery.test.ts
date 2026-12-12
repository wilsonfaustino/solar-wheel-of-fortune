import { act, renderHook } from '@testing-library/react';
import { useMediaQuery } from './useMediaQuery';

describe('useMediaQuery', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('reads the requested breakpoint on first render and follows changes', () => {
    const media = Object.assign(new EventTarget(), { matches: true });
    const matchMedia = vi.fn(() => media);
    vi.stubGlobal('matchMedia', matchMedia);
    const { result } = renderHook(() => useMediaQuery('(max-width: 639px)'));
    expect(result.current).toBe(true);
    expect(matchMedia).toHaveBeenCalledExactlyOnceWith('(max-width: 639px)');
    act(() => {
      media.matches = false;
      media.dispatchEvent(new Event('change'));
    });
    expect(result.current).toBe(false);
  });

  it('unsubscribes from the previous breakpoint on change and unmount', () => {
    const desktop = { matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    const phone = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() };
    vi.stubGlobal('matchMedia', (query: string) => (query === 'desktop' ? desktop : phone));
    const { result, rerender, unmount } = renderHook(useMediaQuery, { initialProps: 'desktop' });
    rerender('phone');
    expect(result.current).toBe(false);
    expect(desktop.removeEventListener).toHaveBeenCalledWith(
      'change',
      desktop.addEventListener.mock.calls[0][1]
    );
    unmount();
    expect(phone.removeEventListener).toHaveBeenCalledWith(
      'change',
      phone.addEventListener.mock.calls[0][1]
    );
  });
});
