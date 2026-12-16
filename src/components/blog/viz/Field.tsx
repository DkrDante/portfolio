"use client";

import { useMemo, useState } from "react";
import { Btn, Frame, Seg, Slider, Stats, rng, s, useTicker } from "./ui";

/* ───────────── RAG: chunking decides what can be found ───────────── */

const SECTIONS = [
  {
    title: "Basic plan",
    sents: ["The Basic plan costs $9 a month.", "It includes 3 projects.", "Refunds are not available on Basic."],
  },
  {
    title: "Pro plan",
    sents: ["The Pro plan costs $29 a month.", "It includes unlimited projects.", "Refunds take 5-7 business days.", "They go back to the original card."],
  },
  {
    title: "Team plan",
    sents: ["The Team plan costs $79 a month.", "It adds shared workspaces and SSO.", "Refunds for Team take 10 business days."],
  },
];
const FLAT = SECTIONS.flatMap((sec, si) => sec.sents.map((t) => ({ t, si })));
const ANSWER = "Refunds take 5-7 business days.";

export function ChunkingDemo() {
  const [mode, setMode] = useState<"fixed" | "structure">("fixed");
  const [size, setSize] = useState(2);
  const [titles, setTitles] = useState(false);

  const chunks = useMemo(() => {
    if (mode === "structure") return SECTIONS.map((_, si) => FLAT.filter((x) => x.si === si));
    const out: (typeof FLAT)[] = [];
    for (let i = 0; i < FLAT.length; i += size) out.push(FLAT.slice(i, i + size));
    return out;
  }, [mode, size]);

  const ai = chunks.findIndex((c) => c.some((x) => x.t === ANSWER));
  const ac = chunks[ai];
  const topics = new Set(ac.map((x) => x.si)).size;
  const hasContext = titles || ac.some((x) => x.t.includes("Pro"));
  const verdict = !hasContext
    ? "The chunk says “5-7 business days” but never says which plan. It looks just like the Team refund chunk."
    : topics > 1
      ? `The chunk mixes ${topics} plans, so its embedding is a blur of all of them and matches none well.`
      : "One plan, with its name attached. This chunk can be found and trusted.";
  const good = hasContext && topics === 1;

  return (
    <Frame
      kicker="sim"
      title="chunking a pricing page"
      caption="The question is 'How long do Pro refunds take?'. Small fixed chunks lose the plan name. Big fixed chunks blend plans together. Chunking on structure, or attaching the section title to every chunk, keeps the answer findable and unambiguous."
    >
      <div className={s.controls}>
        <Seg
          label="chunking"
          value={mode}
          onChange={setMode}
          options={[
            { v: "fixed", l: "fixed size" },
            { v: "structure", l: "by section" },
          ]}
        />
        <Btn amber={titles} onClick={() => setTitles((v) => !v)}>
          {titles ? "✓" : "+"} attach section title
        </Btn>
      </div>
      {mode === "fixed" && (
        <Slider label="sentences per chunk" value={size} min={1} max={6} onChange={setSize} />
      )}
      <div className={s.chunkGrid}>
        {chunks.map((c, i) => (
          <div key={i} className={`${s.chunk} ${i === ai ? (good ? s.chunkGood : s.chunkBad) : ""}`}>
            <span className={s.chunkId}>
              chunk {i + 1}
              {titles && ` · ${[...new Set(c.map((x) => SECTIONS[x.si].title))].join(" + ")}`}
            </span>
            {c.map((x) => (
              <span key={x.t} className={x.t === ANSWER ? s.amber : ""}>
                {x.t}{" "}
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className={`${s.verdict} ${good ? s.good : s.bad}`}>
        <span>answer chunk</span>
        {verdict}
      </div>
    </Frame>
  );
}

/* ───────────── Multi-agent RAG: the confidence gate ───────────── */

const GATE = [
  { q: "office hours on Saturday", support: 0.96, ok: true },
  { q: "refund window for annual plans", support: 0.91, ok: true },
  { q: "max upload size", support: 0.88, ok: true },
  { q: "which regions host data", support: 0.82, ok: true },
  { q: "SSO on the starter tier", support: 0.74, ok: false },
  { q: "API rate limit per key", support: 0.71, ok: true },
  { q: "student discount", support: 0.63, ok: false },
  { q: "export to CSV", support: 0.58, ok: true },
  { q: "HIPAA compliance", support: 0.47, ok: false },
  { q: "on-prem install", support: 0.41, ok: false },
  { q: "second one (follow-up)", support: 0.33, ok: false },
  { q: "price in 2027", support: 0.18, ok: false },
];

export function ConfidenceGate() {
  const [t, setT] = useState(0.7);
  const shipped = GATE.filter((g) => g.support >= t);
  const wrong = shipped.filter((g) => !g.ok).length;
  const clarified = GATE.length - shipped.length;
  const missedRight = GATE.filter((g) => g.support < t && g.ok).length;
  return (
    <Frame
      kicker="sim"
      title="the verifier's confidence gate"
      caption="Twelve answers, each with a support score from the fact-checking agent. Above the threshold, the answer ships. Below it, the bot asks a clarifying question instead. Slide it: a low bar ships confident wrong answers, a high bar asks too many questions. Illustrative scores."
    >
      <Slider label="ship if support ≥" value={t} min={0.1} max={0.99} step={0.01} onChange={setT} format={(v) => v.toFixed(2)} />
      <div className={s.bars}>
        {GATE.map((g) => {
          const ship = g.support >= t;
          return (
            <div key={g.q} className={s.barRow} style={{ gridTemplateColumns: "minmax(120px, 210px) 1fr 92px" }}>
              <span style={{ fontSize: 13 }}>{g.q}</span>
              <div className={s.barTrack}>
                <div className={`${s.barFill} ${ship ? (g.ok ? s.barPick : s.barWrong) : ""}`} style={{ width: `${g.support * 100}%` }} />
                <div className={s.barMark} style={{ left: `${t * 100}%` }} />
              </div>
              <b className={ship ? (g.ok ? s.amber : s.bad) : s.dim} style={{ fontSize: "max(var(--fig-min, 0px), 11px)" }}>
                {ship ? (g.ok ? "ships ✓" : "ships ✗") : "asks"}
              </b>
            </div>
          );
        })}
      </div>
      <Stats
        items={[
          { l: "answered", v: shipped.length },
          { l: "wrong answers shipped", v: wrong, tone: wrong ? "bad" : "good" },
          { l: "clarifying questions", v: clarified },
          { l: "right answers held back", v: missedRight, tone: missedRight > 2 ? "bad" : undefined },
        ]}
      />
    </Frame>
  );
}

/* ───────────── Agents: errors compound ───────────── */

export function ErrorCompounding() {
  const [p, setP] = useState(0.95);
  const [steps, setSteps] = useState(10);
  const [catchRate, setCatch] = useState(0);
  // a check between steps catches a share of errors and retries the step once
  const eff = p + (1 - p) * (catchRate / 100) * p;
  const W = 600;
  const H = 160;
  const L = 36;
  const MAXN = 40;
  const X = (n: number) => L + ((n - 1) / (MAXN - 1)) * (W - L - 10);
  const Y = (v: number) => H - 18 - v * (H - 30);
  const line = (q: number) =>
    Array.from({ length: MAXN }, (_, i) => `${X(i + 1).toFixed(1)},${Y(Math.pow(q, i + 1)).toFixed(1)}`).join(" ");
  const raw = Math.pow(p, steps);
  const checked = Math.pow(eff, steps);
  return (
    <Frame
      kicker="calc"
      title="errors compound"
      caption="The chance that every step of a chain succeeds is the per-step reliability raised to the number of steps. The grey line is the raw chain; the amber line adds a check after each step that catches some errors and retries once. Fewer steps, more reliable steps, or checks between them: those are the only three levers."
    >
      <div className={s.controls}>
        <Slider label="per-step reliability" value={p} min={0.8} max={0.999} step={0.001} onChange={setP} format={(v) => `${(v * 100).toFixed(1)}%`} />
        <Slider label="steps" value={steps} min={1} max={MAXN} onChange={setSteps} />
        <Slider label="errors caught by checks" value={catchRate} min={0} max={90} onChange={setCatch} format={(v) => `${v}%`} />
      </div>
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="task success against number of steps">
        {[0, 0.5, 1].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - 10} y1={Y(v)} y2={Y(v)} stroke="var(--hair)" />
            <text x={L - 6} y={Y(v) + 3} fontSize={9} fill="var(--bone50)" textAnchor="end">
              {v * 100}%
            </text>
          </g>
        ))}
        <polyline points={line(p)} fill="none" stroke="var(--bone32)" strokeWidth={2} />
        {catchRate > 0 && <polyline points={line(eff)} fill="none" stroke="var(--amber)" strokeWidth={2.2} />}
        <line x1={X(steps)} x2={X(steps)} y1={Y(0)} y2={Y(1)} stroke="#ff4f6d" strokeDasharray="2 3" />
        <circle cx={X(steps)} cy={Y(raw)} r={4} fill="var(--bone)" />
        {catchRate > 0 && <circle cx={X(steps)} cy={Y(checked)} r={4} fill="var(--amber)" />}
        <text x={W - 10} y={H - 2} fontSize={9} fill="var(--bone50)" textAnchor="end">
          steps →
        </text>
      </svg>
      <Stats
        items={[
          { l: "task succeeds", v: `${(raw * 100).toFixed(0)}%`, tone: raw < 0.7 ? "bad" : "good" },
          { l: "with checks", v: catchRate ? `${(checked * 100).toFixed(0)}%` : "–", tone: catchRate ? "good" : undefined },
          { l: "effective per step", v: `${(eff * 100).toFixed(1)}%` },
        ]}
      />
    </Frame>
  );
}

/* ───────────── Writing hard tasks: real or fake difficulty? ───────────── */

const DIFF = [
  { t: "The obvious fix makes the visible test pass but breaks a caller in another file.", real: true, why: "Real: the model has to resist the plausible patch and trace the consequences." },
  { t: "The spec is 4,000 words, most of it boilerplate.", real: false, why: "Fake: length adds noise, not reasoning." },
  { t: "Two requirements conflict and the task says which one wins.", real: true, why: "Real: weighing constraints is the skill." },
  { t: "The answer hinges on an edge case almost no expert would think of.", real: false, why: "Fake: that's trivia, a pub quiz question, not engineering." },
  { t: "The spec is vague about what counts as done.", real: false, why: "Fake: the model fails because the task is broken, not because it's hard." },
  { t: "The model must keep state consistent across a 30-step migration.", real: true, why: "Real: long-horizon state is where models genuinely slip." },
  { t: "Ten copies of the same bug, with renamed variables.", real: false, why: "Fake: diversity of surface, not of reasoning." },
  { t: "Checking whether the answer is right is the hard part.", real: true, why: "Real: verification is a skill models skip." },
];

export function RealOrFake() {
  const [ans, setAns] = useState<(boolean | null)[]>(() => DIFF.map(() => null));
  const answered = ans.filter((a) => a !== null).length;
  const right = ans.filter((a, i) => a !== null && a === DIFF[i].real).length;
  return (
    <Frame
      kicker="quiz"
      title="real difficulty or fake difficulty?"
      live={answered === DIFF.length ? `${right}/${DIFF.length}` : `${answered}/${DIFF.length}`}
      caption="Each card describes a reason a task might be hard. Sort them. Fake difficulty makes a task fail for the wrong reason, and a model that 'fails' it hasn't shown you anything."
    >
      <div className={s.quiz}>
        {DIFF.map((d, i) => {
          const a = ans[i];
          const set = (v: boolean) => setAns((x) => x.map((y, k) => (k === i ? v : y)));
          return (
            <div key={d.t} className={`${s.quizCard} ${a === null ? "" : a === d.real ? s.quizRight : s.quizWrong}`}>
              <p>{d.t}</p>
              {a === null ? (
                <div className={s.controls}>
                  <Btn onClick={() => set(true)}>real</Btn>
                  <Btn onClick={() => set(false)}>fake</Btn>
                </div>
              ) : (
                <span className={a === d.real ? s.amber : s.bad}>
                  {a === d.real ? "✓ " : "✗ "}
                  {d.why}
                </span>
              )}
            </div>
          );
        })}
      </div>
      {answered > 0 && (
        <div className={s.controls}>
          <Btn onClick={() => setAns(DIFF.map(() => null))}>reset</Btn>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── Load testing: the closed-loop controller ───────────── */

const CAP = 760; // the service's true capacity in rps, unknown to the controller

function p95At(r: number) {
  const x = Math.min(r / CAP, 0.995);
  return Math.min(3000, 40 + (25 * x) / (1 - x));
}

export function BreakpointController() {
  const [slo, setSlo] = useState(300);
  const [hist, setHist] = useState<{ r: number; lat: number; ok: boolean }[]>([]);
  const [state, setState] = useState({ r: 100, step: 160 });
  const [running, setRunning] = useState(false);
  const done = state.step < 10;

  const tick = () => {
    if (done) {
      setRunning(false);
      return;
    }
    const lat = p95At(state.r);
    const ok = lat <= slo;
    setHist((h) => [...h, { r: state.r, lat, ok }]);
    setState(({ r, step }) => (ok ? { r: r + step, step } : { r: Math.max(20, r - step / 2), step: step / 2 }));
  };
  const ref = useTicker(tick, 450, running && !done);
  const reset = () => {
    setHist([]);
    setState({ r: 100, step: 160 });
    setRunning(false);
  };

  const W = 600;
  const H = 170;
  const L = 44;
  const maxR = 1200;
  const n = Math.max(hist.length, 12);
  const X = (i: number) => L + (i / (n - 1 || 1)) * (W - L - 12);
  const Y = (r: number) => H - 18 - (r / maxR) * (H - 30);
  const best = hist.filter((h) => h.ok).reduce((a, h) => Math.max(a, h.r), 0);

  return (
    <Frame
      kicker="sim"
      title="finding the breaking point"
      live={running ? "probing" : done ? "converged" : false}
      caption="The controller doesn't know the service's capacity. It raises the request rate while p95 latency stays under the SLO, and when it overshoots it backs off and halves its step, like a thermostat or TCP congestion control. Change the SLO and run it again: a stricter target converges lower."
    >
      <div ref={ref} className={s.controls}>
        <Btn amber onClick={() => (done ? (reset(), setRunning(true)) : setRunning((v) => !v))}>
          {running ? "pause" : done ? "run again" : "run controller"}
        </Btn>
        <Btn onClick={tick}>one step</Btn>
        <Btn onClick={reset}>reset</Btn>
      </div>
      <Slider
        label="p95 latency SLO"
        value={slo}
        min={100}
        max={800}
        step={10}
        onChange={(v) => {
          setSlo(v);
          reset();
        }}
        format={(v) => `${v} ms`}
      />
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="request rate over controller steps">
        {[0, 400, 800, 1200].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - 12} y1={Y(v)} y2={Y(v)} stroke="var(--hair)" />
            <text x={L - 6} y={Y(v) + 3} fontSize={9} fill="var(--bone50)" textAnchor="end">
              {v}
            </text>
          </g>
        ))}
        <text x={L} y={10} fontSize={9} fill="var(--bone50)">
          requests / s
        </text>
        {hist.length > 1 && (
          <polyline points={hist.map((h, i) => `${X(i)},${Y(h.r)}`).join(" ")} fill="none" stroke="var(--bone32)" strokeWidth={1.5} />
        )}
        {hist.map((h, i) => (
          <circle key={i} cx={X(i)} cy={Y(h.r)} r={4} fill={h.ok ? "var(--amber)" : "#ff4f6d"} />
        ))}
        {done && <line x1={L} x2={W - 12} y1={Y(best)} y2={Y(best)} stroke="var(--amber)" strokeDasharray="4 3" />}
      </svg>
      <Stats
        items={[
          { l: "current rate", v: `${Math.round(state.r)} rps` },
          { l: "p95 there", v: `${Math.round(p95At(state.r))} ms`, tone: p95At(state.r) <= slo ? "good" : "bad" },
          { l: "step size", v: Math.round(state.step) },
          { l: "breaking point", v: done ? `~${Math.round(best)} rps` : "…", tone: done ? "good" : undefined },
        ]}
      />
    </Frame>
  );
}

/* ───────────── Throttle: jitter vs average ───────────── */

function reactionTimes(mode: "fast" | "steady") {
  const r = rng(11);
  return Array.from({ length: 30 }, (_, i) => {
    if (mode === "steady") return 150 + (r() - 0.5) * 16;
    const hiccup = i % 10 === 9 || r() < 0.03;
    return hiccup ? 380 + r() * 140 : 45 + r() * 35;
  });
}

export function JitterStrip() {
  const [mode, setMode] = useState<"fast" | "steady">("fast");
  const xs = useMemo(() => reactionTimes(mode), [mode]);
  const avg = xs.reduce((a, b) => a + b, 0) / xs.length;
  const sorted = [...xs].sort((a, b) => a - b);
  const p95 = sorted[Math.floor(0.95 * (sorted.length - 1))];
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - avg) ** 2, 0) / xs.length);
  const flinch = xs.filter((x) => x > 250).length;
  const W = 600;
  const H = 150;
  const bw = (W - 20) / xs.length;
  const Y = (v: number) => H - 14 - (v / 560) * (H - 24);
  return (
    <Frame
      kicker="fig"
      title="thirty reactions, two tunings"
      caption="Illustrative timings. 'Chase the average' has the better mean, but every so often it hesitates, and those are the bars people remember. 'Throttled' caps the fast path so every reaction lands at about the same time. The average gets worse. The experience gets better."
    >
      <Seg
        label="tuning"
        value={mode}
        onChange={setMode}
        options={[
          { v: "fast", l: "chase the average" },
          { v: "steady", l: "throttled, consistent" },
        ]}
      />
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="reaction time per interaction">
        <line x1={10} x2={W - 10} y1={Y(250)} y2={Y(250)} stroke="#ff4f6d" strokeDasharray="3 3" strokeOpacity={0.7} />
        <text x={W - 10} y={Y(250) - 4} fontSize={9} fill="#ff4f6d" textAnchor="end">
          feels like a freeze
        </text>
        {xs.map((v, i) => (
          <rect
            key={i}
            x={10 + i * bw + 1}
            y={Y(v)}
            width={bw - 2}
            height={H - 14 - Y(v)}
            fill={v > 250 ? "#ff4f6d" : "var(--amber)"}
            fillOpacity={0.85}
            style={{ transition: "y .3s, height .3s" }}
          />
        ))}
        <line x1={10} x2={W - 10} y1={Y(avg)} y2={Y(avg)} stroke="var(--bone)" strokeDasharray="2 3" />
        <text x={12} y={Y(avg) - 4} fontSize={9} fill="var(--bone72)">
          average {Math.round(avg)} ms
        </text>
      </svg>
      <Stats
        items={[
          { l: "average", v: `${Math.round(avg)} ms`, tone: mode === "fast" ? "good" : undefined },
          { l: "p95", v: `${Math.round(p95)} ms` },
          { l: "jitter (std)", v: `${Math.round(sd)} ms`, tone: sd > 40 ? "bad" : "good" },
          { l: "felt freezes", v: flinch, tone: flinch ? "bad" : "good" },
        ]}
      />
    </Frame>
  );
}

/* ───────────── The lab is a lie ───────────── */

const CONDS = [
  { k: "light", l: "bad lighting", lab: 0.7, field: 0.95 },
  { k: "noise", l: "TV / vacuum running", lab: 0.62, field: 0.93 },
  { k: "facing", l: "user not facing camera", lab: 0.66, field: 0.94 },
  { k: "clutter", l: "cluttered room", lab: 0.8, field: 0.96 },
] as const;

export function LabToField() {
  const [on, setOn] = useState<Record<string, boolean>>({});
  const active = CONDS.filter((c) => on[c.k]);
  const lab = active.reduce((a, c) => a * c.lab, 0.97);
  const field = active.reduce((a, c) => a * c.field, 0.93);
  const row = (l: string, v: number, good: boolean) => (
    <div className={s.barRow} style={{ gridTemplateColumns: "minmax(110px, 170px) 1fr 52px" }}>
      <span style={{ fontSize: 13 }}>{l}</span>
      <div className={s.barTrack}>
        <div className={`${s.barFill} ${good ? s.barPick : s.barWrong}`} style={{ width: `${v * 100}%` }} />
      </div>
      <b>{Math.round(v * 100)}%</b>
    </div>
  );
  return (
    <Frame
      kicker="sim"
      title="from the lab to a living room"
      caption="Illustrative numbers. Switch on the conditions of a real home. The system tuned in a quiet lab looks better until the first one is on, then falls off a cliff. The one tested against the worst conditions starts a little lower and barely moves."
    >
      <div className={s.toggles}>
        {CONDS.map((c) => (
          <button
            key={c.k}
            type="button"
            className={`${s.btn} ${on[c.k] ? s.btnAmber : ""}`}
            aria-pressed={!!on[c.k]}
            onClick={() => setOn((o) => ({ ...o, [c.k]: !o[c.k] }))}
          >
            {on[c.k] ? "✓ " : "+ "}
            {c.l}
          </button>
        ))}
      </div>
      <div className={s.bars}>
        {row("tuned in the lab", lab, lab >= field)}
        {row("tested in the mess", field, field >= lab)}
      </div>
      <Stats
        items={[
          { l: "conditions on", v: `${active.length}/4` },
          { l: "lab-tuned", v: `${Math.round(lab * 100)}%`, tone: lab < 0.6 ? "bad" : undefined },
          { l: "mess-tested", v: `${Math.round(field * 100)}%`, tone: "good" },
        ]}
      />
    </Frame>
  );
}

/* ───────────── Payments are a state machine ───────────── */

type PState = "created" | "authorized" | "captured" | "failed" | "refunded";
const NEXT: Record<string, Partial<Record<PState, PState>>> = {
  authorized: { created: "authorized" },
  captured: { authorized: "captured", created: "captured" },
  failed: { created: "failed", authorized: "failed" },
  refunded: { captured: "refunded" },
};

export function PaymentWebhooks() {
  const [idem, setIdem] = useState(true);
  const [st, setSt] = useState<PState>("created");
  const [seen, setSeen] = useState<string[]>([]);
  const [payouts, setPayouts] = useState(0);
  const [log, setLog] = useState<string[]>(["order #1042 created, awaiting payment"]);
  const [lastCapture, setLastCapture] = useState<string | null>(null);
  const [n, setN] = useState(1);

  const deliver = (kind: string, id: string) => {
    const push = (m: string) => setLog((l) => [...l.slice(-5), m]);
    if (idem && seen.includes(id)) {
      push(`${id} ${kind}: already processed, ignored`);
      return;
    }
    setSeen((x) => [...x, id]);
    const to = NEXT[kind][st];
    if (!to) {
      if (kind === "captured" && st === "captured" && !idem) {
        setPayouts((p) => p + 1);
        push(`${id} captured AGAIN: freelancer paid twice`);
        return;
      }
      push(`${id} ${kind}: can't go ${st} → ${kind}, rejected`);
      return;
    }
    setSt(to);
    if (to === "captured") setPayouts((p) => p + 1);
    if (to === "refunded") setPayouts((p) => p - 1);
    push(`${id} ${kind}: ${st} → ${to}`);
  };
  const fire = (kind: string) => {
    const id = `evt_${n}`;
    setN((v) => v + 1);
    if (kind === "captured") setLastCapture(id);
    deliver(kind, id);
  };
  const reset = () => {
    setSt("created");
    setSeen([]);
    setPayouts(0);
    setLastCapture(null);
    setN(1);
    setLog(["order #1042 created, awaiting payment"]);
  };
  const states: PState[] = ["created", "authorized", "captured", "refunded", "failed"];

  return (
    <Frame
      kicker="sim"
      title="webhooks arrive late, twice, or out of order"
      caption="Fire payment events at the order. Then replay the capture webhook, which payment providers really do send more than once. With idempotent handling, the duplicate is ignored. Turn it off and the freelancer gets paid twice. Invalid transitions are always rejected: the state machine, not the event, decides."
    >
      <div className={s.controls}>
        <Btn onClick={() => fire("authorized")}>authorized</Btn>
        <Btn onClick={() => fire("captured")}>captured</Btn>
        <Btn onClick={() => lastCapture && deliver("captured", lastCapture)}>replay last capture</Btn>
        <Btn onClick={() => fire("refunded")}>refunded</Btn>
        <Btn onClick={() => fire("failed")}>failed</Btn>
        <Btn amber={idem} onClick={() => setIdem((v) => !v)}>
          {idem ? "✓" : "+"} idempotent handler
        </Btn>
        <Btn onClick={reset}>reset</Btn>
      </div>
      <div className={s.flow}>
        {states.map((x) => (
          <span key={x} className={`${s.flowNode} ${x === st ? s.flowOn : ""}`}>
            {x}
          </span>
        ))}
      </div>
      <ul className={s.log}>
        {log.map((l, i) => (
          <li key={i} className={l.includes("twice") ? s.bad : ""}>
            {l}
          </li>
        ))}
      </ul>
      <Stats
        items={[
          { l: "order state", v: st },
          { l: "payouts to freelancer", v: payouts, tone: payouts > 1 ? "bad" : payouts === 1 ? "good" : undefined },
          { l: "events processed", v: seen.length },
        ]}
      />
    </Frame>
  );
}
