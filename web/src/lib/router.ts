import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";

const current = () => window.location.hash.replace(/^#/, "") || "/";

let route = current();
let depth = 0;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

type Direction = "forward" | "back" | "tab";

function transition(direction: Direction, update: () => void) {
  document.documentElement.dataset.direction = direction;
  // After the first move, entrance animations stop replaying on every page.
  document.documentElement.dataset.navigated = "";
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    update();
    return;
  }
  document.startViewTransition(() => flushSync(update));
}

window.addEventListener("popstate", () => {
  depth = Math.max(0, depth - 1);
  transition("back", () => {
    route = current();
    emit();
  });
});

export const useRoute = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => route,
  );

/** Moves between screens with a view transition when the browser supports it. */
export function navigate(to: string, direction: Direction = "forward") {
  if (to === route) return;
  transition(direction, () => {
    history.pushState(null, "", `#${to}`);
    if (direction !== "back") depth += 1;
    route = to;
    emit();
  });
}

/** Goes back inside the app, or home when the page was opened directly. */
export const back = () => {
  if (depth > 0) history.back();
  else navigate("/", "back");
};
