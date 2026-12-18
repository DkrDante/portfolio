"use client";

/**
 * Interface sounds, synthesised with Web Audio: nothing to download.
 * Off by default; the visitor's choice is kept in localStorage.
 */

export type Sound = "tick" | "click" | "page" | "on";

const KEY = "e-sound";
const EVENT = "e:sound";
let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;

export function soundOn(): boolean {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return false;
  }
}

export function setSound(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* private mode: the choice just isn't remembered */
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: on }));
  if (on) play("on");
}

export function onSoundChange(fn: (on: boolean) => void) {
  const h = (e: Event) => fn((e as CustomEvent<boolean>).detail);
  window.addEventListener(EVENT, h);
  return () => window.removeEventListener(EVENT, h);
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function blip(a: AudioContext, freq: number, to: number, dur: number, vol: number, type: OscillatorType, at = 0) {
  const t = a.currentTime + at;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function whoosh(a: AudioContext) {
  if (!noise) {
    noise = a.createBuffer(1, a.sampleRate * 0.6, a.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = a.currentTime;
  const src = a.createBufferSource();
  src.buffer = noise;
  const f = a.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = 1.4;
  f.frequency.setValueAtTime(380, t);
  f.frequency.exponentialRampToValueAtTime(2600, t + 0.42);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.07, t + 0.12);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
  src.stop(t + 0.55);
  blip(a, 180, 120, 0.22, 0.035, "sine", 0.02);
}

/** Play a sound if sound is on (or always, with force). */
export function play(kind: Sound, force = false) {
  if (!force && !soundOn()) return;
  const a = audio();
  if (!a) return;
  switch (kind) {
    case "tick":
      return blip(a, 2600, 2200, 0.03, 0.018, "triangle");
    case "click":
      return blip(a, 900, 420, 0.07, 0.045, "square");
    case "page":
      return whoosh(a);
    case "on":
      blip(a, 660, 660, 0.09, 0.04, "sine");
      return blip(a, 990, 990, 0.12, 0.04, "sine", 0.08);
  }
}
