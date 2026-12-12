import { useEffect, useState } from 'react';
import { toLocalISODay } from '../utils/name';

export function useLocalDay() {
  const [today, setToday] = useState(() => toLocalISODay(new Date()));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;

    function refresh() {
      clearTimeout(timer);
      const now = new Date();
      setToday(toLocalISODay(now));
      // An early timer can still see yesterday, so always schedule the next midnight.
      const midnight = new Date(now).setHours(24, 0, 0, 0);
      timer = setTimeout(refresh, midnight - now.getTime());
    }

    function onVisibilityChange() {
      if (document.visibilityState === 'visible') refresh();
    }

    refresh();
    document.addEventListener('visibilitychange', onVisibilityChange);
    globalThis.addEventListener('focus', refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      globalThis.removeEventListener('focus', refresh);
    };
  }, []);

  return today;
}
