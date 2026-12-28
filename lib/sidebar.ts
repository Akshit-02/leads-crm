import { useSyncExternalStore } from "react";
import { COLLAPSED, KEY } from "./sidebarScript";

const listeners = new Set<() => void>();

const isCollapsed = () =>
  document.documentElement.dataset.sidebar === COLLAPSED;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function toggle() {
  const next = isCollapsed() ? "open" : COLLAPSED;
  document.documentElement.dataset.sidebar = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    // Storage is blocked: the choice lasts until the page is reloaded.
  }
  for (const listener of listeners) listener();
}

/** Whether the sidebar shows icons only. The styles read it from <html>. */
export function useSidebar() {
  const collapsed = useSyncExternalStore(subscribe, isCollapsed, () => false);
  return { collapsed, toggle };
}
