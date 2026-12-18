"use client";

import { play } from "./sound";
import { toggleGrid, useGridShown } from "./GridOverlay";
import { SoundToggle } from "./SoundToggle";

/** The try-it buttons on /colophon. */
export function ColophonControls({ kind }: { kind: "grid" | "sound" }) {
  const grid = useGridShown();

  if (kind === "grid") {
    return (
      <button type="button" className="e-try" aria-pressed={grid} onClick={() => toggleGrid()}>
        <span className="e-try-sq" aria-hidden />
        {grid ? "Hide grid" : "Show grid"}
        <kbd>G</kbd>
      </button>
    );
  }

  return (
    <div className="e-try-row">
      <button type="button" className="e-try" onClick={() => play("page", true)}>
        <span className="e-try-sq" aria-hidden />
        Hear a page change
      </button>
      <button type="button" className="e-try" onClick={() => play("click", true)}>
        <span className="e-try-sq" aria-hidden />
        Hear a click
      </button>
      <SoundToggle className="e-try e-try-plain" />
    </div>
  );
}
