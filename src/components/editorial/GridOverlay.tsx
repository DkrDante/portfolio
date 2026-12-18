"use client";

import { useEffect, useState } from "react";

const ATTR = "data-grid";

export function gridShown() {
  return typeof document !== "undefined" && document.documentElement.hasAttribute(ATTR);
}

export function toggleGrid(force?: boolean) {
  const html = document.documentElement;
  const on = force ?? !html.hasAttribute(ATTR);
  if (on) html.setAttribute(ATTR, "");
  else html.removeAttribute(ATTR);
}

/** Watches the grid switch, for buttons that show its state. */
export function useGridShown() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    setOn(gridShown());
    const mo = new MutationObserver(() => setOn(gridShown()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: [ATTR] });
    return () => mo.disconnect();
  }, []);
  return on;
}

/**
 * The layout grid drawn over the page: 12 columns inside the page margins.
 * Press G (outside text fields) or use the button on /colophon.
 */
export function GridOverlay() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "g" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable]")) return;
      toggleGrid();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="e-grid" aria-hidden>
      <div className="e-grid-cols e-wrap">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i}>
            <i>{String(i + 1).padStart(2, "0")}</i>
          </span>
        ))}
      </div>
    </div>
  );
}
