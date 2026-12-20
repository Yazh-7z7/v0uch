"use client";
/** React view of the on-device visit history; follows changes in this tab and in other tabs. */
import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { VisitCardExport } from "@/domain/visitCardExport";
import { VISITS_KEY, browserVisitStore, createVisitStore, type ShareChannel } from "./visitStore";

const CHANGED = "v0uch:visits-changed";

function subscribe(onChange: () => void) {
  const onStorage = (e: StorageEvent) => e.key === VISITS_KEY && onChange();
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGED, onChange);
  };
}

/** The raw stored string is a stable snapshot; parsing happens once per change. */
function rawSnapshot(): string | null {
  try {
    return window.localStorage.getItem(VISITS_KEY);
  } catch {
    return null;
  }
}

export function useVisits() {
  const store = useMemo(() => browserVisitStore(), []);
  const raw = useSyncExternalStore(subscribe, rawSnapshot, () => null);
  const visits = useMemo(() => createVisitStore({ getItem: () => raw, setItem: () => {}, removeItem: () => {} }).list(), [raw]);

  const changed = () => window.dispatchEvent(new Event(CHANGED));
  return {
    visits,
    save: useCallback((card: VisitCardExport) => (store.save(card), changed()), [store]),
    markUsed: useCallback((id: string, c: ShareChannel) => (store.markUsed(id, c), changed()), [store]),
    remove: useCallback((id: string) => (store.remove(id), changed()), [store]),
    clear: useCallback(() => (store.clear(), changed()), [store]),
  };
}
