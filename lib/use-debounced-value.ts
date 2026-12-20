"use client";

import { useEffect, useState } from "react";

/**
 * Hook utilitas untuk menunda pembaruan nilai (debouncing) agar pencarian
 * tidak memicu request beruntun pada setiap ketukan tombol.
 */
export function useDebouncedValue<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(value);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
