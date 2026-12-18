"use client";

import { useEffect, useState } from "react";
import { onSoundChange, setSound, soundOn } from "./sound";

/** "Sound off / on" switch with four small level bars that move while on. */
export function SoundToggle({ className = "" }: { className?: string }) {
  const [on, setOn] = useState(false);

  useEffect(() => {
    setOn(soundOn());
    return onSoundChange(setOn);
  }, []);

  return (
    <button
      type="button"
      className={`e-sound ${className}`}
      aria-pressed={on}
      onClick={() => setSound(!on)}
      title={on ? "Turn interface sounds off" : "Turn interface sounds on"}
    >
      <span>Sound {on ? "on" : "off"}</span>
      <span className="e-sound-bars" data-on={on || undefined} aria-hidden>
        <i />
        <i />
        <i />
        <i />
      </span>
    </button>
  );
}
