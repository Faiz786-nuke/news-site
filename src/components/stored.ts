"use client";

import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; value: unknown }>();

function read<T>(key: string, fallback: T): T {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    // Storage can be blocked; fall through to what this tab remembers.
    return (cache.get(key)?.value as T) ?? fallback;
  }
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  let value = fallback;
  try {
    if (raw) value = JSON.parse(raw) as T;
  } catch {
    value = fallback;
  }
  cache.set(key, { raw, value });
  return value;
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
}

/** State kept on this device and shared between tabs. `fallback` must be a stable reference. */
export function useStored<T>(key: string, fallback: T): [T, (update: (old: T) => T) => void] {
  const value = useSyncExternalStore(subscribe, () => read(key, fallback), () => fallback);
  const set = useCallback((update: (old: T) => T) => {
    const next = update(read(key, fallback));
    const raw = JSON.stringify(next);
    try {
      localStorage.setItem(key, raw);
    } catch {
      // Keep working for this visit even if nothing can be saved.
    }
    cache.set(key, { raw, value: next });
    listeners.forEach((fn) => fn());
  }, [key, fallback]);
  return [value, set];
}
