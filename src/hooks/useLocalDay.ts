import { useEffect, useState } from 'react';
import { toLocalISODay } from '../utils/name';

export function useLocalDay() {
  const [today, setToday] = useState(() => toLocalISODay(new Date()));

  useEffect(() => {
    const nextMidnight = new Date(`${today}T00:00`);
    nextMidnight.setDate(nextMidnight.getDate() + 1);
    const timer = setTimeout(
      () => setToday(toLocalISODay(new Date())),
      nextMidnight.getTime() - Date.now()
    );
    return () => clearTimeout(timer);
  }, [today]);

  return today;
}
