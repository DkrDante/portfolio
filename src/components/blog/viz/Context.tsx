"use client";

import { useState } from "react";
import { Frame, Seg, Slider, Stats, s } from "./ui";

/* ───────────── Where the answer sits in the pile ───────────── */

/** Liu et al. 2023, Table 6: GPT-3.5-Turbo, 20 documents, [position, accuracy %] */
const MEASURED: [number, number][] = [
  [1, 75.8],
  [5, 57.2],
  [10, 53.8],
  [15, 55.4],
  [20, 63.2],
];
const CLOSED_BOOK = 56.1;
const DOCS = 20;

/** straight line between the measured positions */
function accuracyAt(pos: number) {
  const i = Math.max(1, MEASURED.findIndex(([p]) => p >= pos));
  const [p0, a0] = MEASURED[i - 1];
  const [p1, a1] = MEASURED[i];
  return a0 + ((pos - p0) / (p1 - p0)) * (a1 - a0);
}

export function AnswerPosition() {
  const [pos, setPos] = useState(1);
  const acc = accuracyAt(pos);
  const diff = acc - CLOSED_BOOK;
  const measured = MEASURED.some(([p]) => p === pos);

  const W = 600;
  const H = 230;
  const left = 38;
  const x = (p: number) => left + 8 + ((p - 1) / (DOCS - 1)) * (W - left - 24);
  const y = (v: number) => 12 + ((80 - v) / 30) * (H - 48);

  return (
    <Frame
      kicker="sim"
      title="where you put the answer"
      live={`doc ${pos} of ${DOCS}`}
      caption="Play with it. Slide the answer from the top of the pile to the middle. Watch it dip below the dashed line, which is the model with no documents at all. Then move it to the end and see it recover, but not all the way. Dots are GPT-3.5-Turbo results from Liu et al.; the line between them is filled in. The axis starts at 50%."
    >
      <div className={s.controls}>
        <Slider label="position of the answer document" value={pos} min={1} max={DOCS} onChange={setPos} />
      </div>
      <div style={{ display: "flex", gap: 2, height: 22 }} aria-hidden>
        {Array.from({ length: DOCS }, (_, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              background: i + 1 === pos ? "var(--amber)" : "var(--night)",
              border: `1px solid ${i + 1 === pos ? "var(--amber)" : "var(--hair2)"}`,
            }}
          />
        ))}
      </div>
      <svg
        className={s.svg}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Accuracy by position of the answer document: 75.8% first, 53.8% in the middle, 63.2% last, against 56.1% with no documents"
      >
        {[50, 60, 70, 80].map((v) => (
          <g key={v}>
            <line x1={left} x2={W - 8} y1={y(v)} y2={y(v)} stroke="var(--hair)" />
            <text x={left - 6} y={y(v) + 3} fontSize={10} fill="var(--bone50)" textAnchor="end">
              {v}%
            </text>
          </g>
        ))}
        {MEASURED.map(([p]) => (
          <text key={p} x={x(p)} y={H - 8} fontSize={10} fill="var(--bone50)" textAnchor="middle">
            {p}
          </text>
        ))}
        <line x1={left} x2={W - 8} y1={y(CLOSED_BOOK)} y2={y(CLOSED_BOOK)} stroke="var(--bone72)" strokeDasharray="5 5" />
        <text x={left + 4} y={y(CLOSED_BOOK) + 20} fontSize={10} fill="var(--bone72)">
          no documents
        </text>
        <polyline
          points={MEASURED.map(([p, a]) => `${x(p)},${y(a)}`).join(" ")}
          fill="none"
          stroke="var(--amber)"
          strokeWidth={2}
        />
        {MEASURED.map(([p, a]) => (
          <circle key={p} cx={x(p)} cy={y(a)} r={3} fill="var(--amber)" />
        ))}
        <line x1={x(pos)} x2={x(pos)} y1={12} y2={y(50)} stroke="var(--bone)" strokeOpacity={0.5} />
        <circle cx={x(pos)} cy={y(acc)} r={6} fill="var(--bone)" stroke="var(--ink)" strokeWidth={2} />
      </svg>
      <Stats
        items={[
          { l: measured ? "accuracy (measured)" : "accuracy (filled in)", v: `${measured ? "" : "~"}${acc.toFixed(1)}%` },
          { l: "no documents at all", v: `${CLOSED_BOOK}%` },
          {
            l: "documents helped by",
            v: `${diff < 0 ? "−" : "+"}${Math.abs(diff).toFixed(1)} pts`,
            tone: diff < 0 ? "bad" : "good",
          },
        ]}
      />
    </Frame>
  );
}

/* ───────────── What an agent's context is made of ───────────── */

const SYSTEM = 2000;
const TASK = 300;
const QUESTION = 100;
const TOOL = 2500; // one full tool output
const NOTE = 40; // the one-liner left behind when it is cleared
const SUMMARY = 800; // the compacted run so far
const KEEP = 3; // recent outputs that stay in full
const EVERY = 10;

function desk(steps: number, clear: boolean, compact: boolean) {
  const live = compact ? steps % EVERY : steps;
  const full = clear ? Math.min(live, KEEP) : live;
  const summary = compact && steps >= EVERY ? SUMMARY : 0;
  return [
    { l: "system prompt", v: SYSTEM, c: "var(--bone50)" },
    { l: "task", v: TASK, c: "var(--amber)" },
    { l: "tool outputs", v: full * TOOL, c: "#ff4f6d" },
    { l: "notes + summary", v: (live - full) * NOTE + summary, c: "#5ec8f2" },
    { l: "current question", v: QUESTION, c: "var(--amber)" },
  ];
}

export function AgentDesk() {
  const [steps, setSteps] = useState(25);
  const [clear, setClear] = useState<"off" | "on">("off");
  const [compact, setCompact] = useState<"off" | "on">("off");
  const parts = desk(steps, clear === "on", compact === "on");
  const total = parts.reduce((a, p) => a + p.v, 0);
  const share = ((TASK + QUESTION) / total) * 100;

  return (
    <Frame
      kicker="play"
      title="what's actually on the desk"
      live={`step ${steps}`}
      caption="Move the steps slider and watch the task shrink to a sliver of the desk. Then turn on clearing and compaction and see how much of the desk goes back to what you actually asked. Token sizes are made up but ordinary: 2,500 per tool output, 300 for the task, 100 for the question. Clearing keeps the last three outputs."
    >
      <div className={s.controls}>
        <Slider label="agent steps" value={steps} min={0} max={60} onChange={setSteps} />
      </div>
      <div className={s.controls}>
        <Seg
          label="clear old tool results"
          value={clear}
          onChange={setClear}
          options={[
            { v: "off", l: "keep every result" },
            { v: "on", l: "clear old tool results" },
          ]}
        />
        <Seg
          label="compact every 10 steps"
          value={compact}
          onChange={setCompact}
          options={[
            { v: "off", l: "no compaction" },
            { v: "on", l: "compact every 10 steps" },
          ]}
        />
      </div>
      <div style={{ display: "flex", height: 34, background: "var(--night)" }} aria-hidden>
        {parts.map((p) => (
          <div key={p.l} style={{ width: `${(p.v / total) * 100}%`, background: p.c, transition: "width 0.25s" }} />
        ))}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 18px", fontSize: 13 }}>
        {parts.map((p) => (
          <span key={p.l} style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
            <span style={{ width: 10, height: 10, background: p.c }} aria-hidden />
            {p.l} <span className={`${s.mono} ${s.dim}`}>{p.v.toLocaleString("en-US")}</span>
          </span>
        ))}
      </div>
      <Stats
        items={[
          { l: "total tokens", v: total.toLocaleString("en-US") },
          { l: "task + question", v: `${share.toFixed(1)}%`, tone: share < 1 ? "bad" : "good" },
          { l: "tool outputs", v: `${((parts[2].v / total) * 100).toFixed(0)}%` },
        ]}
      />
    </Frame>
  );
}
