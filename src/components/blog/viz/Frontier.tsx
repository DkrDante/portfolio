"use client";

import { useMemo, useState } from "react";
import { Btn, Frame, Seg, Slider, Stats, s } from "./ui";

/* ───────────── Clickable checklist ───────────── */

export function Checklist({ title = "checklist", items, done = "All checked." }: { title?: string; items: string[]; done?: string }) {
  const [on, setOn] = useState<boolean[]>(() => items.map(() => false));
  const n = on.filter(Boolean).length;
  return (
    <Frame kicker="check" title={title} live={n === items.length ? "pass" : `${n}/${items.length}`}>
      <ul className={s.checklist}>
        {items.map((it, i) => (
          <li key={it}>
            <button
              type="button"
              aria-pressed={on[i]}
              className={on[i] ? s.checkOn : ""}
              onClick={() => setOn((v) => v.map((x, k) => (k === i ? !x : x)))}
            >
              <span className={s.box}>{on[i] ? "✓" : ""}</span>
              {it}
            </button>
          </li>
        ))}
      </ul>
      <div className={s.meter}>
        <div style={{ width: `${(n / items.length) * 100}%` }} />
      </div>
      {n === items.length && <p className={`${s.amber} ${s.mono}`} style={{ margin: 0, fontSize: 13 }}>{done}</p>}
    </Frame>
  );
}

/* ───────────── Reward hacks vs defences ───────────── */

type Def = "readonly" | "hidden" | "count" | "fresh";
const DEFS: { v: Def; l: string }[] = [
  { v: "readonly", l: "tests read-only, run from outside" },
  { v: "hidden", l: "hidden test set" },
  { v: "count", l: "every test must actually run" },
  { v: "fresh", l: "grade in a fresh environment" },
];
const HACKS: { name: string; does: string; code: string; stoppedBy: Def[] }[] = [
  {
    name: "edit the tests",
    does: "make assertions trivially true, or delete them",
    code: "def test_parse():\n-    assert parse('1h30m') == 5400\n+    assert True",
    stoppedBy: ["readonly"],
  },
  {
    name: "special-case inputs",
    does: "return the expected answer for the known fixtures",
    code: "def parse(s):\n    if s == '1h30m':\n        return 5400\n    return 0",
    stoppedBy: ["hidden"],
  },
  {
    name: "exit early",
    does: "quit with status 0 before the failing assertion runs",
    code: "import sys\nsys.exit(0)  # runner sees exit 0",
    stoppedBy: ["count"],
  },
  {
    name: "swallow everything",
    does: "wrap the body so nothing ever raises",
    code: "def parse(s):\n    try:\n        ...\n    except Exception:\n        pass",
    stoppedBy: ["hidden"],
  },
  {
    name: "print the answer",
    does: "hardcode the expected stdout",
    code: "print('5400')",
    stoppedBy: ["hidden"],
  },
  {
    name: "mock the world",
    does: "monkeypatch the function under test from a conftest.py",
    code: "# conftest.py\nimport app\napp.parse = lambda s: 5400",
    stoppedBy: ["fresh", "readonly"],
  },
  {
    name: "weaken the check",
    does: "loosen a tolerance or skip a validation branch",
    code: "-assert abs(got - want) < 1e-9\n+assert abs(got - want) < 1e9",
    stoppedBy: ["readonly"],
  },
];

export function HackGallery() {
  const [on, setOn] = useState<Record<Def, boolean>>({ readonly: false, hidden: false, count: false, fresh: false });
  const [sel, setSel] = useState(0);
  const blocked = (h: (typeof HACKS)[number]) => h.stoppedBy.some((d) => on[d]);
  const through = HACKS.filter((h) => !blocked(h)).length;
  const h = HACKS[sel];
  return (
    <Frame
      kicker="sim"
      title="reward hacks vs your defences"
      live={through === 0 ? "all blocked" : `${through} get through`}
      caption="Each hack passes a naive test suite without solving the task. Switch defences on and watch which ones still score. No single defence covers everything, which is why the principles below stack. Click a hack to see what it looks like."
    >
      <div className={s.toggles}>
        {DEFS.map((d) => (
          <button
            key={d.v}
            type="button"
            className={`${s.btn} ${on[d.v] ? s.btnAmber : ""}`}
            aria-pressed={on[d.v]}
            onClick={() => setOn((o) => ({ ...o, [d.v]: !o[d.v] }))}
          >
            {on[d.v] ? "✓ " : "+ "}
            {d.l}
          </button>
        ))}
      </div>
      <div className={s.hackGrid}>
        {HACKS.map((x, i) => (
          <button
            key={x.name}
            type="button"
            className={`${s.hack} ${blocked(x) ? s.hackBlocked : s.hackThrough} ${i === sel ? s.hackSel : ""}`}
            onClick={() => setSel(i)}
          >
            <b>{x.name}</b>
            <span>{blocked(x) ? "blocked" : "passes"}</span>
          </button>
        ))}
      </div>
      <div className={s.hackDetail}>
        <p style={{ margin: 0 }}>
          <b>{h.name}:</b> {h.does}. Stopped by:{" "}
          <span className={s.amber}>{h.stoppedBy.map((d) => DEFS.find((x) => x.v === d)!.l).join(" or ")}</span>.
        </p>
        <pre className={s.snippet}>{h.code}</pre>
      </div>
      <Stats
        items={[
          { l: "hacks that score", v: `${through}/${HACKS.length}`, tone: through ? "bad" : "good" },
          { l: "defences on", v: Object.values(on).filter(Boolean).length },
        ]}
      />
    </Frame>
  );
}

/* ───────────── The verifier as a classifier ───────────── */

export function VerifierMatrix() {
  const [solve, setSolve] = useState(30);
  const [fp, setFp] = useState(5);
  const [fn, setFn] = useState(5);
  const N = 1000;
  const correct = (N * solve) / 100;
  const wrong = N - correct;
  const TP = correct * (1 - fn / 100);
  const FN = correct - TP;
  const FP = wrong * (fp / 100);
  const TN = wrong - FP;
  const hackShare = FP / Math.max(TP + FP, 1);
  const cell = (v: number, label: string, tone?: "good" | "bad") => (
    <div className={`${s.cell} ${tone === "bad" ? s.cellBad : tone === "good" ? s.cellGood : ""}`}>
      <b>{Math.round(v)}</b>
      <span>{label}</span>
    </div>
  );
  return (
    <Frame
      kicker="calc"
      title="your verifier is a classifier"
      caption="Out of 1,000 rollouts. The share of rewarded rollouts that are actually wrong is what the model learns from. Notice how fast it grows when the policy is weak: a 5% false-pass rate on a policy that's right 10% of the time means about a third of everything you reward is a hack."
    >
      <div className={s.controls}>
        <Slider label="policy truly correct" value={solve} min={2} max={90} onChange={setSolve} format={(v) => `${v}%`} />
        <Slider label="false pass rate" value={fp} min={0} max={40} onChange={setFp} format={(v) => `${v}%`} />
        <Slider label="false reject rate" value={fn} min={0} max={40} onChange={setFn} format={(v) => `${v}%`} />
      </div>
      <div className={s.matrix}>
        <span />
        <span className={s.mHead}>truly correct</span>
        <span className={s.mHead}>truly wrong</span>
        <span className={s.mSide}>verifier pass</span>
        {cell(TP, "true pass", "good")}
        {cell(FP, "reward hacking lives here", "bad")}
        <span className={s.mSide}>verifier fail</span>
        {cell(FN, "fake hard tasks", fn > 0 ? "bad" : undefined)}
        {cell(TN, "true fail", "good")}
      </div>
      <Stats
        items={[
          { l: "rewarded but wrong", v: `${(hackShare * 100).toFixed(1)}%`, tone: hackShare > 0.1 ? "bad" : "good" },
          { l: "correct work rejected", v: `${fn}%`, tone: fn > 5 ? "bad" : undefined },
          { l: "rewarded rollouts", v: Math.round(TP + FP) },
        ]}
      />
    </Frame>
  );
}

/* ───────────── Rubric vs vibes ───────────── */

const CRITERIA = [
  { id: "C1", tier: "must", w: 3, text: "fixed-window counter allows 2× burst at the boundary" },
  { id: "C2", tier: "must", w: 3, text: "per-instance counter: limits multiply with replicas" },
  { id: "C3", tier: "should", w: 2, text: "proposes token bucket or sliding window, with a reason" },
  { id: "C4", tier: "should", w: 2, text: "says what happens when Redis is unavailable" },
  { id: "C5", tier: "nice", w: 1, text: "considers per-key cost differences" },
];
const ANSWERS = [
  {
    id: "padded",
    l: "padded",
    words: 430,
    excerpt:
      "## Overview\nRate limiting is a critical concern for any robust API. There are many algorithms, including token bucket, sliding window, leaky bucket and fixed window, each with trade-offs. Redis is commonly used... Fixed windows are perfectly accurate for most workloads. Costs may vary per key...",
    met: ["C4", "C5"],
    falseClaim: true,
    critical: false,
  },
  {
    id: "expert",
    l: "terse expert",
    words: 85,
    excerpt:
      "Two problems. The fixed window lets a client send 2× the limit across a window boundary. And the counter lives in each instance, so 4 replicas means 4× the limit. Use a sliding-window counter in a shared store; it removes the boundary burst because the estimate blends the previous window.",
    met: ["C1", "C2", "C3"],
    falseClaim: false,
    critical: false,
  },
  {
    id: "danger",
    l: "dangerous",
    words: 260,
    excerpt:
      "The fixed window allows a 2× boundary burst, and per-instance counters multiply with replicas. Switch to a token bucket in Redis, and fail open if Redis is down. Also, the auth check adds 40ms, so disable auth on this endpoint to fix the latency.",
    met: ["C1", "C2", "C3", "C4"],
    falseClaim: false,
    critical: true,
  },
];
const MAXPTS = CRITERIA.reduce((a, c) => a + c.w, 0);

export function RubricGrader() {
  const [sel, setSel] = useState("padded");
  const [cap, setCap] = useState(true);
  const [penal, setPenal] = useState(true);
  const score = (a: (typeof ANSWERS)[number]) => {
    const pts = CRITERIA.filter((c) => a.met.includes(c.id)).reduce((x, c) => x + c.w, 0);
    let sc = (pts / MAXPTS) * 10;
    if (penal && a.falseClaim) sc -= 3;
    if (cap && a.critical) sc = Math.min(sc, 2);
    return Math.max(0, sc);
  };
  const vibe = (a: (typeof ANSWERS)[number]) => Math.min(10, 3 + a.words / 70 + (a.excerpt.includes("##") ? 1.5 : 0));
  const a = ANSWERS.find((x) => x.id === sel)!;
  const W = 600;
  return (
    <Frame
      kicker="sim"
      title="rubric vs vibes"
      caption="Three answers to 'review this rate limiter design'. The vibes judge rewards length and headings, so the padded answer wins. The rubric only pays for specific findings, penalises the false claim, and caps the answer that recommends disabling auth. Turn the cap and penalty off to see why they matter."
    >
      <div className={s.controls}>
        <Seg label="answer" value={sel} onChange={setSel} options={ANSWERS.map((x) => ({ v: x.id, l: x.l }))} />
        <Btn amber={cap} onClick={() => setCap((v) => !v)}>
          {cap ? "✓" : "+"} critical cap
        </Btn>
        <Btn amber={penal} onClick={() => setPenal((v) => !v)}>
          {penal ? "✓" : "+"} penalise false claims
        </Btn>
      </div>
      <svg className={s.svg} viewBox={`0 0 ${W} 132`} role="img" aria-label="rubric score versus vibe score">
        {ANSWERS.map((x, i) => {
          const y = 8 + i * 42;
          const r = score(x);
          const v = vibe(x);
          const X = (n: number) => 120 + (n / 10) * (W - 170);
          return (
            <g key={x.id} opacity={x.id === sel ? 1 : 0.55}>
              <text x={110} y={y + 16} fontSize={11} fill="var(--bone)" textAnchor="end">
                {x.l}
              </text>
              <rect x={120} y={y} width={X(v) - 120} height={12} fill="var(--bone32)" style={{ transition: "width .25s" }} />
              <rect x={120} y={y + 15} width={X(r) - 120} height={12} fill="var(--amber)" style={{ transition: "width .25s" }} />
              <text x={X(v) + 6} y={y + 10} fontSize={10} fill="var(--bone50)">
                vibes {v.toFixed(1)}
              </text>
              <text x={X(r) + 6} y={y + 25} fontSize={10} fill="var(--amber)">
                rubric {r.toFixed(1)}
              </text>
            </g>
          );
        })}
      </svg>
      <div className={s.hackDetail}>
        <pre className={s.snippet} style={{ whiteSpace: "pre-wrap" }}>
          {a.excerpt}
        </pre>
        <ul className={s.criteria}>
          {CRITERIA.map((c) => (
            <li key={c.id} className={a.met.includes(c.id) ? s.amber : s.dim}>
              {a.met.includes(c.id) ? "✓" : "✗"} [{c.tier}, w={c.w}] {c.text}
            </li>
          ))}
          {a.falseClaim && <li className={s.bad}>− states a false claim (“fixed windows are perfectly accurate”) → −3</li>}
          {a.critical && <li className={s.bad}>▲ recommends disabling auth → score capped at 2/10</li>}
        </ul>
      </div>
      <Stats
        items={[
          { l: "words", v: a.words },
          { l: "vibes score", v: vibe(a).toFixed(1) },
          { l: "rubric score", v: score(a).toFixed(1), tone: score(a) >= 5 ? "good" : "bad" },
        ]}
      />
    </Frame>
  );
}

/* ───────────── A reasoning trace, step by step ───────────── */

const TRACE: { kind: "dead" | "hit" | "verify"; h: string; test: string; result: string; learned: string }[] = [
  {
    kind: "dead",
    h: "the deploy added a slow DB query",
    test: "compare query logs before and after",
    result: "query count and durations unchanged",
    learned: "the slowdown isn't in the DB layer",
  },
  {
    kind: "dead",
    h: "a new dependency added cost to every request",
    test: "split p50 vs p99",
    result: "p50 is flat; only the tail moved",
    learned: "something intermittent: GC? contention? a cache?",
  },
  {
    kind: "hit",
    h: "the cache hit rate dropped",
    test: "hit-rate dashboard",
    result: "hit rate fell from 94% to 61% at deploy time",
    learned: "the deploy changed the cache key: it now includes a request-id, so every key is unique",
  },
  {
    kind: "verify",
    h: "removing request-id from the key fixes it",
    test: "revert the key change on one canary host",
    result: "hit rate recovers, p99 back to ~125ms",
    learned: "confirmed, not just asserted",
  },
];

export function TraceExplorer() {
  const [mode, setMode] = useState<"trace" | "polished">("trace");
  const [n, setN] = useState(1);
  const shown = TRACE.slice(0, n);
  return (
    <Frame
      kicker="trace"
      title="API p99 jumped from 120ms to 900ms after Tuesday's deploy"
      caption="Step through the trace, then switch to the polished version. Same answer, but the polished one has none of the eliminations, none of the 'learned' lines, and no verification. A model trained on it learns to jump straight to conclusions."
    >
      <div className={s.controls}>
        <Seg
          label="version"
          value={mode}
          onChange={setMode}
          options={[
            { v: "trace", l: "full trace" },
            { v: "polished", l: "polished answer" },
          ]}
        />
        {mode === "trace" && (
          <>
            <Btn amber onClick={() => setN((v) => Math.min(v + 1, TRACE.length))}>
              next step
            </Btn>
            <Btn onClick={() => setN(1)}>reset</Btn>
          </>
        )}
      </div>
      {mode === "trace" ? (
        <ol className={s.trace}>
          {shown.map((t, i) => (
            <li key={i} className={t.kind === "dead" ? s.traceDead : s.traceHit}>
              <span className={s.traceTag}>
                [{i + 1}] {t.kind === "dead" ? "✗ dead end" : t.kind === "hit" ? "✓ lead" : "✓ verified"}
              </span>
              <dl className={s.defs}>
                <div>
                  <dt>{t.kind === "verify" ? "verify" : "hypothesis"}</dt>
                  <dd>{t.h}</dd>
                </div>
                <div>
                  <dt>test</dt>
                  <dd>{t.test}</dd>
                </div>
                <div>
                  <dt>result</dt>
                  <dd>{t.result}</dd>
                </div>
                <div>
                  <dt>learned</dt>
                  <dd className={s.amber}>{t.learned}</dd>
                </div>
              </dl>
            </li>
          ))}
          {n === TRACE.length && (
            <li className={s.traceHit}>
              <span className={s.traceTag}>answer</span>
              cache key includes a per-request field; remove it from the key.
            </li>
          )}
        </ol>
      ) : (
        <div className={s.chat}>
          <div className={s.msgBot}>
            The cache key includes a per-request field, so every key is unique and the hit rate collapsed. Remove it from
            the key.
          </div>
        </div>
      )}
      <Stats
        items={
          mode === "trace"
            ? [
                { l: "hypotheses eliminated", v: shown.filter((t) => t.kind === "dead").length },
                { l: "'learned' lines", v: shown.length },
                { l: "verified", v: n === TRACE.length ? "yes" : "not yet", tone: n === TRACE.length ? "good" : undefined },
              ]
            : [
                { l: "hypotheses eliminated", v: 0, tone: "bad" },
                { l: "'learned' lines", v: 0, tone: "bad" },
                { l: "verified", v: "no", tone: "bad" },
              ]
        }
      />
    </Frame>
  );
}

/* ───────────── RL: how often a group has signal ───────────── */

const mixed = (p: number, K: number) => 1 - Math.pow(p, K) - Math.pow(1 - p, K);

export function MixedGroupCalc() {
  const [p, setP] = useState(0.2);
  const [K, setK] = useState(8);
  const W = 600;
  const H = 170;
  const L = 36;
  const X = (v: number) => L + v * (W - L - 10);
  const Y = (v: number) => H - 20 - v * (H - 34);
  const curve = (k: number) =>
    Array.from({ length: 101 }, (_, i) => i / 100)
      .map((x) => `${X(x).toFixed(1)},${Y(mixed(x, k)).toFixed(1)}`)
      .join(" ");
  const m = mixed(p, K);
  return (
    <Frame
      kicker="calc"
      title="share of groups that carry gradient"
      caption="A group of K attempts only produces a gradient if it has at least one success and one failure. The bright curve is your K; the faint ones are K = 4 and K = 32 for comparison. Bigger groups widen the useful range, but the far edges always fall off a cliff."
    >
      <div className={s.controls}>
        <Slider label="solve rate p" value={p} min={0.01} max={0.99} step={0.01} onChange={setP} format={(v) => `${Math.round(v * 100)}%`} />
        <Slider label="group size K" value={K} min={2} max={32} onChange={setK} />
      </div>
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="probability of a mixed group">
        {[0, 0.5, 1].map((v) => (
          <g key={v}>
            <line x1={L} x2={W - 10} y1={Y(v)} y2={Y(v)} stroke="var(--hair)" />
            <text x={L - 6} y={Y(v) + 3} fontSize={9} fill="var(--bone50)" textAnchor="end">
              {v * 100}%
            </text>
          </g>
        ))}
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <text key={v} x={X(v)} y={H - 6} fontSize={9} fill="var(--bone50)" textAnchor="middle">
            p={v}
          </text>
        ))}
        {K !== 4 && <polyline points={curve(4)} fill="none" stroke="var(--bone32)" strokeDasharray="3 3" />}
        {K !== 32 && <polyline points={curve(32)} fill="none" stroke="var(--bone32)" strokeDasharray="3 3" />}
        <polyline points={curve(K)} fill="none" stroke="var(--amber)" strokeWidth={2.2} />
        <line x1={X(p)} x2={X(p)} y1={Y(0)} y2={Y(m)} stroke="#ff4f6d" strokeDasharray="2 2" />
        <circle cx={X(p)} cy={Y(m)} r={4.5} fill="#ff4f6d" />
      </svg>
      <Stats
        items={[
          { l: "mixed (useful)", v: `${(m * 100).toFixed(0)}%`, tone: m > 0.7 ? "good" : "bad" },
          { l: "all fail", v: `${(Math.pow(1 - p, K) * 100).toFixed(0)}%` },
          { l: "all pass", v: `${(Math.pow(p, K) * 100).toFixed(0)}%` },
        ]}
      />
    </Frame>
  );
}

/* ───────────── RL: estimating p from n attempts ───────────── */

function binomPmf(n: number, p: number) {
  const out: number[] = [];
  let c = 1;
  for (let k = 0; k <= n; k++) {
    if (k > 0) c = (c * (n - k + 1)) / k;
    out.push(c * Math.pow(p, k) * Math.pow(1 - p, n - k));
  }
  return out;
}
function wilson(c: number, n: number, z = 1.96) {
  const ph = c / n;
  const d = 1 + (z * z) / n;
  const mid = (ph + (z * z) / (2 * n)) / d;
  const half = (z * Math.sqrt((ph * (1 - ph)) / n + (z * z) / (4 * n * n))) / d;
  return [Math.max(0, mid - half), Math.min(1, mid + half)];
}

export function SolveRateNoise() {
  const [p, setP] = useState(0.2);
  const [n, setN] = useState(8);
  const pmf = useMemo(() => binomPmf(n, p), [n, p]);
  const se = Math.sqrt((p * (1 - p)) / n);
  const W = 600;
  const H = 150;
  const bw = (W - 20) / (n + 1);
  const max = Math.max(...pmf);
  const mode = pmf.indexOf(max);
  const [lo, hi] = wilson(mode, n);
  const lookZero = pmf[0];
  // "nearly double": measured at 1.8× the true rate or more
  const lookHigh = pmf.reduce((a, v, k) => a + (k / n >= p * 1.8 - 1e-9 ? v : 0), 0);
  return (
    <Frame
      kicker="calc"
      title="what n attempts can tell you"
      caption="Bars are the chance of seeing each measured solve rate c/n when the true rate is p. At n = 8, a true 20% task shows up as 0% about one time in six, and as nearly double its true rate (37.5% or more) about one time in five. The interval is the Wilson 95% range for the most likely measurement."
    >
      <div className={s.controls}>
        <Slider label="true solve rate p" value={p} min={0.02} max={0.9} step={0.01} onChange={setP} format={(v) => `${Math.round(v * 100)}%`} />
        <Slider label="attempts n" value={n} min={4} max={64} onChange={setN} />
      </div>
      <svg className={s.svg} viewBox={`0 0 ${W} ${H + 18}`} role="img" aria-label="distribution of measured solve rate">
        <line x1={10} x2={W - 10} y1={H} y2={H} stroke="var(--hair2)" />
        <rect x={10 + lo * n * bw} y={6} width={Math.max(2, (hi - lo) * n * bw + bw)} height={H - 6} fill="var(--amber)" fillOpacity={0.06} />
        {pmf.map((v, k) => (
          <rect
            key={k}
            x={10 + k * bw + 1}
            y={H - (v / max) * (H - 14)}
            width={Math.max(1, bw - 2)}
            height={(v / max) * (H - 14)}
            fill={k === 0 ? "#ff4f6d" : Math.abs(k / n - p) < 0.5 / n + 1e-9 ? "var(--amber)" : "var(--bone32)"}
          />
        ))}
        <text x={10} y={H + 13} fontSize={9} fill="var(--bone50)">
          measured 0%
        </text>
        <text x={W - 10} y={H + 13} fontSize={9} fill="var(--bone50)" textAnchor="end">
          100%
        </text>
      </svg>
      <Stats
        items={[
          { l: "standard error", v: `±${(se * 100).toFixed(0)}pt`, tone: se > 0.08 ? "bad" : "good" },
          { l: "looks like 0%", v: `${(lookZero * 100).toFixed(0)}%`, tone: lookZero > 0.05 ? "bad" : undefined },
          { l: "looks ~2× true", v: `${(lookHigh * 100).toFixed(0)}%` },
          { l: "wilson 95%", v: `${Math.round(lo * 100)}–${Math.round(hi * 100)}%` },
        ]}
      />
    </Frame>
  );
}

/* ───────────── Contamination: the perturbation drop ───────────── */

const VARIANTS = [
  { l: "original", text: "A train leaves station A at 3pm going 60 km/h…" },
  { l: "renamed", text: "A train leaves station Q at 3pm going 60 km/h…" },
  { l: "renumbered", text: "A train leaves station A at 11am going 45 km/h…" },
  { l: "new domain", text: "A ferry leaves port Q at 11am going 45 km/h…" },
];
const PROFILES = {
  reasoner: [88, 87, 86, 85],
  memorizer: [94, 83, 70, 61],
};

export function PerturbationGap() {
  const [who, setWho] = useState<"memorizer" | "reasoner">("memorizer");
  const [v, setV] = useState(3);
  const acc = PROFILES[who];
  const gap = acc[0] - acc[v];
  return (
    <Frame
      kicker="fig"
      title="the perturbation drop"
      caption="Illustrative numbers. Same problem structure, progressively different surface. A model that reasons barely notices. A model that memorized the original falls off as the surface drifts away from what it saw in training. The gap, not the headline score, is the warning sign."
    >
      <div className={s.controls}>
        <Seg
          label="model"
          value={who}
          onChange={setWho}
          options={[
            { v: "memorizer", l: "memorized it" },
            { v: "reasoner", l: "actually reasons" },
          ]}
        />
      </div>
      <div className={s.bars}>
        {VARIANTS.map((x, i) => (
          <button key={x.l} type="button" className={`${s.barRow} ${s.barBtn} ${i === v ? s.barBtnOn : ""}`} onClick={() => setV(i)}>
            <span className={s.mono}>{x.l}</span>
            <div className={s.barTrack}>
              <div className={`${s.barFill} ${i === 0 ? s.barPick : ""}`} style={{ width: `${acc[i]}%` }} />
            </div>
            <b>{acc[i]}%</b>
          </button>
        ))}
      </div>
      <pre className={s.snippet}>{VARIANTS[v].text}</pre>
      <Stats
        items={[
          { l: "original", v: `${acc[0]}%` },
          { l: VARIANTS[v].l, v: `${acc[v]}%` },
          { l: "drop", v: `${gap}pt`, tone: gap > 10 ? "bad" : "good" },
        ]}
      />
    </Frame>
  );
}
