import { useSyncExternalStore } from "react";

/** A small store the engine writes and React reads. `use` takes a slice that is stable between updates. */
export function createStore<S extends object>(initial: S) {
  let state = initial;
  const listeners = new Set<() => void>();
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => void listeners.delete(l);
  };
  return {
    get: () => state,
    set(patch: Partial<S>) {
      state = { ...state, ...patch };
      listeners.forEach((l) => l());
    },
    use: <T>(pick: (s: S) => T): T => useSyncExternalStore(subscribe, () => pick(state), () => pick(initial)),
  };
}
