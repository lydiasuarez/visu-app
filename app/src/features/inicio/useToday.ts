import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { dayKey } from '@/core';

/** Cada cuánto se comprueba si ha cambiado el día con la app abierta. */
const CHECK_MS = 60_000;

/**
 * Día de hoy («2026-12-11») que se actualiza solo: a medianoche con la app
 * abierta y al volver a ella (p. ej. a la mañana siguiente).
 */
export function useToday(): string {
  const [today, setToday] = useState(() => dayKey(new Date()));
  useEffect(() => {
    const check = () => setToday(dayKey(new Date()));
    const timer = setInterval(check, CHECK_MS);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  return today;
}
