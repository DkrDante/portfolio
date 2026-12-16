"use client";

import { useMemo, useState } from "react";
import { Btn, Frame, Seg, Slider, Stats, rng, s } from "./ui";

/* ───────────── Floating-point addition depends on order ───────────── */

const NUMS = [1e16, 3.75, -1e16, 0.1, 2.5e15, 7.3, -2.5e15, 0.002];

const fmtNum = (v: number) => (Math.abs(v) >= 1e6 ? v.toExponential(1).replace("+", "") : String(v));

function shuffled(a: number[], r: () => number) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export function ShuffleSum() {
  const [order, setOrder] = useState(NUMS);
  const [seen, setSeen] = useState<[number, number][]>(() => [[NUMS.reduce((a, b) => a + b, 0), 1]]);
  const [seed, setSeed] = useState(1);

  const shuffle = (times: number) => {
    const r = rng(seed * 104729);
    const m = new Map(seen);
    let last = order;
    for (let k = 0; k < times; k++) {
      last = shuffled(NUMS, r);
      const t = last.reduce((a, b) => a + b, 0);
      m.set(t, (m.get(t) || 0) + 1);
    }
    setOrder(last);
    setSeen([...m.entries()]);
    setSeed((v) => v + 1);
  };
  const reset = () => {
    setOrder(NUMS);
    setSeen([[NUMS.reduce((a, b) => a + b, 0), 1]]);
  };

  const total = order.reduce((a, b) => a + b, 0);
  const runs = seen.reduce((a, [, n]) => a + n, 0);
  const sorted = [...seen].sort((a, b) => a[0] - b[0]);

  return (
    <Frame
      kicker="play"
      title="same eight numbers, different order"
      live={`${seen.length} distinct`}
      caption="Each shuffle adds the same eight numbers left to right in 64-bit floating point. The exact answer is 11.152. Shuffle a few times and watch the count of different 'correct' answers climb."
    >
      <div className={s.chips}>
        {order.map((v, i) => (
          <span key={i} className={s.chip}>
            {fmtNum(v)}
          </span>
        ))}
      </div>
      <div className={s.controls}>
        <Btn amber onClick={() => shuffle(1)}>
          shuffle
        </Btn>
        <Btn onClick={() => shuffle(100)}>shuffle ×100</Btn>
        <Btn onClick={reset}>reset</Btn>
      </div>
      <Stats
        items={[
          { l: "this order sums to", v: String(total) },
          { l: "orders tried", v: runs },
          { l: "distinct totals", v: seen.length, tone: seen.length > 1 ? "bad" : undefined },
        ]}
      />
      <div className={s.chips} aria-label="distinct totals seen">
        {sorted.map(([t, n]) => (
          <span key={t} className={`${s.chip} ${t === total ? "" : s.chipAlt}`} title={`${n} time${n === 1 ? "" : "s"}`}>
            {String(t)} <span className={s.dim}>×{n}</span>
          </span>
        ))}
      </div>
    </Frame>
  );
}

/* ───────────── Batch size picks the kernel, the kernel picks the rounding ───────────── */

const K = 512;
const VEC = (() => {
  const r = rng(42);
  const x: number[] = [];
  const w: number[] = [];
  for (let i = 0; i < K; i++) {
    x.push(Math.fround(r() * 2 - 1));
    w.push(Math.fround(r() * 2 - 1));
  }
  return { x, w };
})();

/** float32 dot product, inner dimension split into `splits` chunks summed separately */
function dot(splits: number) {
  const f = Math.fround;
  const c = K / splits;
  let tot = f(0);
  for (let j = 0; j < splits; j++) {
    let p = f(0);
    for (let i = j * c; i < (j + 1) * c; i++) p = f(p + f(VEC.x[i] * VEC.w[i]));
    tot = f(tot + p);
  }
  return tot;
}

/** the kind of heuristic a matmul library uses: small batch, split K to keep the cores busy */
const splitsFor = (batch: number) => (batch <= 4 ? 16 : batch <= 16 ? 8 : batch <= 64 ? 4 : 1);

export function BatchCrowd() {
  const [users, setUsers] = useState(200);
  const [mode, setMode] = useState<"default" | "invariant">("default");
  const splits = mode === "invariant" ? 1 : splitsFor(users);
  const ref = dot(1).toPrecision(9);
  const out = dot(splits).toPrecision(9);

  return (
    <Frame
      kicker="sim"
      title="your row, other people's batch"
      live={splits === 1 ? "single pass" : `split-K ×${splits}`}
      caption="Drag the slider. Your prompt never changed, only the crowd did. One output of a 512-long dot product in 32-bit floats: with a small batch the kernel splits the sum into chunks to keep the GPU busy, and the last digits move. Batch-invariant kernels use one order for every batch size."
    >
      <Seg
        label="kernels"
        value={mode}
        onChange={setMode}
        options={[
          { v: "default", l: "default kernels" },
          { v: "invariant", l: "batch-invariant kernels" },
        ]}
      />
      <div className={s.controls}>
        <Slider label="other users right now" value={users} min={1} max={256} onChange={setUsers} />
      </div>
      <div className={s.bars}>
        <span className={s.barsHead}>inner dimension (K = {K}), as the kernel chops it</span>
        <div style={{ display: "flex", gap: 2, height: 22 }} aria-hidden>
          {Array.from({ length: splits }, (_, i) => (
            <div
              key={i}
              style={{
                flex: 1,
                background: i % 2 ? "rgba(255, 176, 0, 0.22)" : "rgba(255, 176, 0, 0.38)",
                border: "1px solid rgba(255, 176, 0, 0.5)",
              }}
            />
          ))}
        </div>
      </div>
      <div className={s.mono} style={{ fontSize: 22, letterSpacing: "0.02em" }} aria-live="polite">
        {out.split("").map((ch, i) => (
          <span key={i} className={ch !== ref[i] ? s.amber : undefined}>
            {ch}
          </span>
        ))}
      </div>
      <Stats
        items={[
          { l: "batch size", v: users },
          { l: "chunks summed", v: splits },
          { l: "matches single pass", v: out === ref ? "yes" : "no", tone: out === ref ? "good" : "bad" },
        ]}
      />
    </Frame>
  );
}

/* ───────────── Near-ties decide which tokens flip ───────────── */

function gauss(r: () => number) {
  const u = Math.max(r(), 1e-12);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

export function NearTie() {
  const [gap, setGap] = useState(0.3);
  const [noise, setNoise] = useState(0.05);
  const [seed, setSeed] = useState(1);

  const flips = useMemo(() => {
    const r = rng(seed * 7919 + 11);
    let n = 0;
    for (let k = 0; k < 1000; k++) {
      if (noise * gauss(r) > gap + noise * gauss(r)) n++;
    }
    return n;
  }, [gap, noise, seed]);

  const top = 5;
  const width = (v: number) => `${Math.min(100, (v / (top + 0.5)) * 100)}%`;

  return (
    <Frame
      kicker="play"
      title="1000 greedy picks with a little noise"
      live={`${flips}/1000 flipped`}
      caption="Two tokens' scores (logits) and some numeric noise added to each on every run. Greedy decoding takes whichever is higher. Set the gap close to zero and watch a tiny bit of noise decide the answer."
    >
      <div className={s.controls}>
        <Slider label="gap between 1st and 2nd" value={gap} min={0} max={1} step={0.005} onChange={setGap} format={(v) => v.toFixed(3)} />
        <Slider label="numeric noise" value={noise} min={0} max={0.3} step={0.005} onChange={setNoise} format={(v) => v.toFixed(3)} />
      </div>
      <div className={s.bars}>
        <div className={s.barRow}>
          <span className={s.mono}>·Queens</span>
          <div className={s.barTrack}>
            <div className={`${s.barFill} ${s.barPick}`} style={{ width: width(top + gap) }} />
          </div>
          <b>{(top + gap).toFixed(3)}</b>
        </div>
        <div className={s.barRow}>
          <span className={s.mono}>·New</span>
          <div className={s.barTrack}>
            <div className={s.barFill} style={{ width: width(top) }} />
          </div>
          <b>{top.toFixed(3)}</b>
        </div>
      </div>
      <div className={s.controls}>
        <Btn onClick={() => setSeed((v) => v + 1)}>run 1000 again</Btn>
      </div>
      <Stats
        items={[
          { l: "first place won", v: 1000 - flips },
          { l: "second place won", v: flips, tone: flips > 0 ? "bad" : "good" },
          { l: "gap ÷ noise", v: noise === 0 ? "∞" : (gap / noise).toFixed(1) },
        ]}
      />
    </Frame>
  );
}

/* ───────────── How many runs it takes to see a flake ───────────── */

export function FlakeCatcher() {
  const [pct, setPct] = useState(2);
  const [runs, setRuns] = useState(10);
  const [seed, setSeed] = useState(1);
  const p = pct / 100;
  const caught = 1 - Math.pow(1 - p, runs);
  const half = Math.ceil(Math.log(0.5) / Math.log(1 - p));

  const strip = useMemo(() => {
    const r = rng(seed * 6151 + 3);
    return Array.from({ length: runs }, () => r() < p);
  }, [runs, p, seed]);
  const fails = strip.filter(Boolean).length;

  return (
    <Frame
      kicker="play"
      title="reference runs vs a hidden flake"
      live={`${(caught * 100).toFixed(0)}% to catch`}
      caption="Each square is one run of the reference solution in a fresh container. Amber passed. Red failed for a reason the solution has no control over. Set the flake to 1% and see how many passing runs it takes before you'd ever notice."
    >
      <div className={s.controls}>
        <Slider label="flake rate" value={pct} min={0.1} max={10} step={0.1} onChange={setPct} format={(v) => `${v.toFixed(1)}%`} />
        <Slider label="reference runs" value={runs} min={1} max={200} onChange={setRuns} />
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 3 }} aria-label={`${fails} failures in ${runs} runs`}>
        {strip.map((bad, i) => (
          <span
            key={i}
            style={{
              width: 10,
              height: 10,
              background: bad ? "#ff4f6d" : "rgba(255, 176, 0, 0.45)",
            }}
          />
        ))}
      </div>
      <div className={s.controls}>
        <Btn onClick={() => setSeed((v) => v + 1)}>run the batch again</Btn>
      </div>
      <Stats
        items={[
          { l: "chance of seeing it", v: `${(caught * 100).toFixed(caught < 0.995 ? 0 : 1)}%`, tone: caught < 0.9 ? "bad" : "good" },
          { l: "failures this batch", v: `${fails}/${runs}`, tone: fails ? "bad" : undefined },
          { l: "runs for a coin flip's chance", v: half },
        ]}
      />
    </Frame>
  );
}
