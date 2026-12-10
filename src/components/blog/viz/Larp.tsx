"use client";

import { useState } from "react";
import { Btn, Frame, Seg, Slider, Stats, s, useTicker } from "./ui";

/* ───────────── Coyote time ───────────── */

const LOOP = 2000; // ms per run
const EDGE = 1200; // ms when the runner leaves the platform

export function CoyoteTime() {
  const [coyote, setCoyote] = useState(100);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [tries, setTries] = useState({ n: 0, ok: 0, saved: 0 });
  const ref = useTicker(
    () => {
      const nv = t + 40;
      if (nv < LOOP) {
        setT(nv);
        return;
      }
      setT(LOOP);
      setRunning(false);
      if (!result) {
        setResult({ ok: false, msg: "didn't jump: fell" });
        setTries((x) => ({ ...x, n: x.n + 1 }));
      }
    },
    40,
    running,
  );
  const start = () => {
    setT(0);
    setResult(null);
    setRunning(true);
  };
  const jump = () => {
    if (!running || result) return;
    const late = t - EDGE;
    let r: { ok: boolean; msg: string };
    if (late < 0) r = { ok: true, msg: `clean jump, ${-late} ms before the edge` };
    else if (late <= coyote) r = { ok: true, msg: `saved by coyote time: ${late} ms after leaving the edge` };
    else r = { ok: false, msg: `${late} ms too late: fell` };
    setResult(r);
    setTries((x) => ({ n: x.n + 1, ok: x.ok + (r.ok ? 1 : 0), saved: x.saved + (r.ok && late >= 0 ? 1 : 0) }));
  };

  const W = 600;
  const H = 120;
  const edgeX = 330;
  const x = 20 + (t / LOOP) * (W - 60);
  const past = t > EDGE;
  const jumped = result?.ok;
  const fallen = past && !jumped && (result !== null || t - EDGE > coyote);
  const y = jumped ? 40 : fallen ? Math.min(H, 70 + ((t - EDGE) / 6) ** 1.3) : 70;

  return (
    <Frame
      kicker="play"
      title="coyote time"
      caption="Press run, then press jump as the square reaches the edge of the platform. With coyote time set to 0, you have to jump before the edge, which feels unfair even when it's technically correct. Give yourself 100 ms or so after leaving the edge and the same reflexes start landing. Players never notice it, they just stop rage-quitting."
    >
      <div ref={ref} className={s.controls}>
        <Btn onClick={start}>run</Btn>
        <Btn amber onClick={jump}>
          jump
        </Btn>
        <Slider label="coyote window" value={coyote} min={0} max={250} step={10} onChange={setCoyote} format={(v) => `${v} ms`} />
      </div>
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="runner and platform">
        <rect x={0} y={84} width={edgeX} height={36} fill="var(--panel2)" stroke="var(--hair2)" />
        <rect x={470} y={84} width={W - 470} height={36} fill="var(--panel2)" stroke="var(--hair2)" />
        <rect
          x={edgeX}
          y={84}
          width={(coyote / LOOP) * (W - 60)}
          height={4}
          fill="var(--amber)"
          fillOpacity={0.5}
        />
        <text x={edgeX + 4} y={100} fontSize={9} fill="var(--bone50)">
          coyote window
        </text>
        <rect x={x} y={y} width={14} height={14} fill={result ? (result.ok ? "var(--amber)" : "#ff4f6d") : "var(--bone)"} />
      </svg>
      <div className={`${s.verdict} ${result ? (result.ok ? s.good : s.bad) : ""}`}>
        <span>last attempt</span>
        {result ? result.msg : running ? "running… press jump" : "press run"}
      </div>
      <Stats
        items={[
          { l: "attempts", v: tries.n },
          { l: "landed", v: tries.ok, tone: "good" },
          { l: "saved by coyote time", v: tries.saved },
        ]}
      />
    </Frame>
  );
}

/* ───────────── Local models: the agent re-reads its context ───────────── */

export function PrefillWait() {
  const [ctx, setCtx] = useState(12000);
  const [steps, setSteps] = useState(20);
  const [where, setWhere] = useState<"laptop" | "cloud">("laptop");
  const [cache, setCache] = useState(false);
  const speed = where === "laptop" ? 300 : 5000; // prompt tokens per second, illustrative
  const perStep = cache ? 1500 : ctx; // with a prompt cache, only new tokens get processed
  const secs = (steps * perStep) / speed;
  const fmt = (x: number) => (x >= 120 ? `${(x / 60).toFixed(1)} min` : `${Math.round(x)} s`);
  return (
    <Frame
      kicker="calc"
      title="time spent re-reading context"
      caption="Illustrative speeds. An agent sends its whole context back to the model on every step, and the model has to read all of it before writing a single token. On a laptop, prompt processing is the slow part. A prompt cache that reuses the unchanged prefix helps more than a faster model would."
    >
      <div className={s.controls}>
        <Seg
          label="where the model runs"
          value={where}
          onChange={setWhere}
          options={[
            { v: "laptop", l: "14B on a laptop" },
            { v: "cloud", l: "cloud GPU" },
          ]}
        />
        <Btn amber={cache} onClick={() => setCache((v) => !v)}>
          {cache ? "✓" : "+"} prompt cache
        </Btn>
      </div>
      <div className={s.controls}>
        <Slider label="context per step" value={ctx} min={2000} max={32000} step={1000} onChange={setCtx} format={(v) => `${v / 1000}k tokens`} />
        <Slider label="agent steps" value={steps} min={5} max={60} onChange={setSteps} />
      </div>
      <Stats
        items={[
          { l: "tokens read in total", v: `${Math.round((steps * perStep) / 1000)}k` },
          { l: "prompt speed", v: `${speed} tok/s` },
          { l: "waiting on reading", v: fmt(secs), tone: secs > 300 ? "bad" : "good" },
        ]}
      />
    </Frame>
  );
}

/* ───────────── Phone + tmux: what survives what ───────────── */

const EVENTS = [
  { k: "close", l: "close Termius" },
  { k: "signal", l: "phone loses signal" },
  { k: "network", l: "switch Wi-Fi → mobile data" },
  { k: "reboot", l: "Mac restarts at 3am" },
] as const;

export function SessionSurvival() {
  const [tmux, setTmux] = useState(true);
  const [resurrect, setResurrect] = useState(true);
  const [ev, setEv] = useState<(typeof EVENTS)[number]["k"]>("close");
  let verdict: string;
  let ok: boolean;
  if (ev === "reboot") {
    ok = tmux && resurrect;
    verdict = !tmux
      ? "Everything is gone. The processes died with the machine."
      : resurrect
        ? "Continuum saved the layout 15 minutes ago; resurrect brings back the windows, panes and nvim sessions on boot. A dev server needs starting again."
        : "tmux died with the machine. Without resurrect, the sessions are gone.";
  } else {
    ok = tmux;
    const why =
      ev === "network"
        ? " Tailscale keeps the same address on the new network, so reconnecting finds the Mac straight away."
        : "";
    verdict = tmux
      ? `The SSH connection drops, but tmux keeps every program running on the Mac. Reattach and it's exactly where you left it.${why}`
      : `The SSH session dies and takes its programs with it: the half-finished agent run, the editor, the dev server.${why}`;
  }
  return (
    <Frame
      kicker="sim"
      title="what survives what"
      caption="The phone is only a remote control. Pick something that goes wrong and see what's still running afterwards. tmux handles disconnects. Resurrect and continuum handle restarts."
    >
      <div className={s.flow}>
        {["phone (Termius)", "Tailscale mesh", "MacBook", "tmux", "nvim · lazygit · agents · dev server"].map((x, i) => (
          <span key={x} style={{ display: "contents" }}>
            {i > 0 && <span className={s.flowArrow}>→</span>}
            <span className={`${s.flowNode} ${i === 3 && !tmux ? s.flowOff : ""}`}>{x}</span>
          </span>
        ))}
      </div>
      <div className={s.controls}>
        <Btn amber={tmux} onClick={() => setTmux((v) => !v)}>
          {tmux ? "✓" : "+"} tmux
        </Btn>
        <Btn amber={resurrect} onClick={() => setResurrect((v) => !v)}>
          {resurrect ? "✓" : "+"} resurrect + continuum
        </Btn>
      </div>
      <Seg label="what happens" value={ev} onChange={setEv} options={EVENTS.map((e) => ({ v: e.k, l: e.l }))} />
      <div className={`${s.verdict} ${ok ? s.good : s.bad}`}>
        <span>{ok ? "survives" : "lost"}</span>
        {verdict}
      </div>
    </Frame>
  );
}

/* ───────────── AeroSpace-style tiling ───────────── */

const APPS = ["Ghostty", "Zen", "Neovim", "Obsidian", "Discord", "Spotify"];

export function TilingDemo() {
  const [wins, setWins] = useState<string[]>(["Ghostty", "Zen"]);
  const [focus, setFocus] = useState(0);
  const [layout, setLayout] = useState<"tiles" | "accordion">("tiles");
  const [floating, setFloating] = useState<string | null>(null);
  const tiled = wins.filter((w) => w !== floating);
  const f = Math.min(focus, wins.length - 1);
  const focusedName = wins[f];

  const open = () => {
    const next = APPS.find((a) => !wins.includes(a));
    if (!next) return;
    setWins((w) => [...w, next]);
    setFocus(wins.length);
  };
  const close = () => {
    if (!wins.length) return;
    if (floating === focusedName) setFloating(null);
    setWins((w) => w.filter((_, i) => i !== f));
    setFocus((v) => Math.max(0, v - 1));
  };
  const move = (d: number) => setFocus((v) => (wins.length ? (v + d + wins.length) % wins.length : 0));
  const swap = (d: number) => {
    const j = f + d;
    if (j < 0 || j >= wins.length) return;
    setWins((w) => {
      const c = [...w];
      [c[f], c[j]] = [c[j], c[f]];
      return c;
    });
    setFocus(j);
  };

  const W = 600;
  const H = 260;
  const G = 8;
  const top = 22;
  const rects: Record<string, { x: number; y: number; w: number; h: number }> = {};
  const n = tiled.length;
  if (n) {
    if (layout === "tiles") {
      const w = (W - G * (n + 1)) / n;
      tiled.forEach((name, i) => (rects[name] = { x: G + i * (w + G), y: top + G, w, h: H - top - 2 * G }));
    } else {
      const sliver = 22;
      const fi = Math.max(0, tiled.indexOf(focusedName));
      const big = W - 2 * G - sliver * (n - 1);
      let x = G;
      tiled.forEach((name, i) => {
        const w = i === fi ? big : sliver;
        rects[name] = { x, y: top + G, w, h: H - top - 2 * G };
        x += w;
      });
    }
  }
  if (floating) rects[floating] = { x: W * 0.28, y: top + 40, w: W * 0.44, h: H * 0.55 };

  return (
    <Frame
      kicker="play"
      title="a tiling window manager, in miniature"
      caption="Every window gets a slot and nothing overlaps. Open and close windows, move focus with alt-h/alt-l, swap with alt-shift-h/l, flip between tiles and accordion, and float the odd app out. The buttons show the keybinds from my config."
    >
      <div className={s.controls}>
        <Btn onClick={open}>open window</Btn>
        <Btn onClick={close}>close focused</Btn>
        <Btn onClick={() => move(-1)}>alt-h</Btn>
        <Btn onClick={() => move(1)}>alt-l</Btn>
        <Btn onClick={() => swap(-1)}>alt-shift-h</Btn>
        <Btn onClick={() => swap(1)}>alt-shift-l</Btn>
        <Btn amber={layout === "accordion"} onClick={() => setLayout((l) => (l === "tiles" ? "accordion" : "tiles"))}>
          {layout === "tiles" ? "alt-comma → accordion" : "alt-slash → tiles"}
        </Btn>
        <Btn amber={!!floating && floating === focusedName} onClick={() => focusedName && setFloating((fl) => (fl === focusedName ? null : focusedName))}>
          alt-shift-space float
        </Btn>
      </div>
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="tiled windows">
        <rect x={0} y={0} width={W} height={H} fill="var(--night)" stroke="var(--hair2)" />
        <rect x={0} y={0} width={W} height={top} fill="var(--panel2)" />
        <text x={10} y={15} fontSize={10} fill="var(--bone72)">
          1 · {layout} · {wins.length} windows
        </text>
        {[...tiled, ...(floating ? [floating] : [])].map((name) => {
          const r = rects[name];
          if (!r) return null;
          const isF = name === focusedName;
          return (
            <g key={name} style={{ transition: "all .25s" }} onClick={() => setFocus(wins.indexOf(name))} cursor="pointer">
              <rect
                x={r.x}
                y={r.y}
                width={Math.max(r.w, 2)}
                height={r.h}
                fill="var(--panel)"
                stroke={isF ? "var(--amber)" : "var(--hair2)"}
                strokeWidth={isF ? 2 : 1}
                style={{ transition: "all .25s" }}
              />
              {r.w > 60 && (
                <text x={r.x + 10} y={r.y + 20} fontSize={11} fill={isF ? "var(--amber)" : "var(--bone72)"}>
                  {name}
                  {name === floating ? " (floating)" : ""}
                </text>
              )}
            </g>
          );
        })}
        {!wins.length && (
          <text x={W / 2} y={H / 2} fontSize={12} fill="var(--bone50)" textAnchor="middle">
            empty workspace
          </text>
        )}
      </svg>
      <Stats
        items={[
          { l: "focused", v: focusedName || "–" },
          { l: "tiled", v: tiled.length },
          { l: "overlapping", v: floating ? 1 : 0 },
        ]}
      />
    </Frame>
  );
}

/* ───────────── Terminal aliases ───────────── */

const ALIASES: Record<string, { cmd: string; out: string[] }> = {
  ll: { cmd: "eza -l --icons", out: ["drwxr-xr-x   src", ".rw-r--r--   package.json", ".rw-r--r--   README.md"] },
  llt: { cmd: "eza -T --icons", out: [".", "├── src", "│   └── app", "├── package.json", "└── README.md"] },
  z: { cmd: "zoxide", out: ["(jumps to the most-used directory matching your query)"] },
  work: { cmd: "tmux attach-session -t work", out: ["[attached to session 'work': 3 windows, exactly as you left them]"] },
};

export function AliasTerminal() {
  const [input, setInput] = useState("");
  const [hist, setHist] = useState<string[]>(["# try: ll, llt, z, work"]);
  const run = (raw: string) => {
    const c = raw.trim();
    if (!c) return;
    const a = ALIASES[c.split(" ")[0]];
    const lines = a ? [`$ ${c}`, `  → ${a.cmd}`, ...a.out] : [`$ ${c}`, `zsh: command not found: ${c} (not one of my aliases, anyway)`];
    setHist((h) => [...h, ...lines].slice(-14));
    setInput("");
  };
  return (
    <Frame kicker="term" title="my aliases, expanded" caption="Type an alias and press enter to see what it expands to. Fewer keystrokes, same commands.">
      <div className={s.controls}>
        {Object.keys(ALIASES).map((k) => (
          <Btn key={k} onClick={() => run(k)}>
            {k}
          </Btn>
        ))}
      </div>
      <ul className={s.log} style={{ height: 200 }}>
        {hist.map((l, i) => (
          <li key={i} className={l.startsWith("  →") ? s.amber : l.startsWith("#") ? s.dim : ""}>
            {l}
          </li>
        ))}
      </ul>
      <input
        className={s.textIn}
        value={input}
        placeholder="$ type an alias and press enter"
        onChange={(e) => setInput(e.target.value.slice(0, 40))}
        onKeyDown={(e) => e.key === "Enter" && run(input)}
        aria-label="terminal input"
        spellCheck={false}
      />
    </Frame>
  );
}
