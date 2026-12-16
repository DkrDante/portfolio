"use client";

import { useMemo, useState } from "react";
import { Frame, Seg, Slider, Stats, rng, s } from "./ui";

/* ───────────── Reliability diagram + temperature scaling ───────────── */

const BINS = [0.55, 0.65, 0.75, 0.85, 0.93, 0.98];
const COUNT = [40, 70, 110, 180, 260, 340];
// the model is right less often than it claims, typical of a fine-tuned classifier
const ACC = BINS.map((c) => 0.5 + (c - 0.5) * 0.62);

const logit = (p: number) => Math.log(p / (1 - p));
const sig = (z: number) => 1 / (1 + Math.exp(-z));

export function ReliabilityDiagram() {
  const [T, setT] = useState(1);
  const conf = BINS.map((c) => sig(logit(c) / T));
  const n = COUNT.reduce((a, b) => a + b, 0);
  const ece = conf.reduce((e, c, i) => e + (COUNT[i] / n) * Math.abs(c - ACC[i]), 0);
  const avgConf = conf.reduce((e, c, i) => e + (COUNT[i] / n) * c, 0);
  const avgAcc = ACC.reduce((e, a, i) => e + (COUNT[i] / n) * a, 0);

  const S = 260;
  const p = 30;
  const X = (v: number) => p + ((v - 0.5) / 0.5) * (S - p - 10);
  const Y = (v: number) => S - p - ((v - 0.5) / 0.5) * (S - p - 10);

  return (
    <Frame
      kicker="fig"
      title="reliability diagram"
      caption="Each dot is a confidence bucket: how sure the model said it was (x) against how often it was actually right (y). Dots below the diagonal are overconfidence. Temperature scaling divides the logits by one number T, which leaves every prediction's ranking alone and only fixes how loudly it talks. Around T≈2.2 the error bottoms out; push past it and the model turns timid instead."
    >
      <Slider label="temperature T" value={T} min={0.6} max={3.5} step={0.1} onChange={setT} format={(v) => v.toFixed(1)} />
      <svg className={s.svg} viewBox={`0 0 ${S} ${S}`} style={{ maxWidth: 360, margin: "0 auto" }} role="img" aria-label="reliability diagram">
        {[0.5, 0.75, 1].map((v) => (
          <g key={v}>
            <line x1={X(0.5)} x2={X(1)} y1={Y(v)} y2={Y(v)} stroke="var(--hair)" />
            <text x={p - 4} y={Y(v) + 3} fontSize={9} fill="var(--bone50)" textAnchor="end">
              {v}
            </text>
            <text x={X(v)} y={S - p + 14} fontSize={9} fill="var(--bone50)" textAnchor="middle">
              {v}
            </text>
          </g>
        ))}
        <line x1={X(0.5)} y1={Y(0.5)} x2={X(1)} y2={Y(1)} stroke="var(--bone32)" strokeDasharray="3 3" />
        <text x={X(0.98)} y={Y(1) + 14} fontSize={9} fill="var(--bone50)" textAnchor="end">
          perfect
        </text>
        {conf.map((c, i) => (
          <g key={i}>
            <line x1={X(c)} x2={X(c)} y1={Y(c)} y2={Y(ACC[i])} stroke="#ff4f6d" strokeOpacity={0.6} />
            <circle cx={X(c)} cy={Y(ACC[i])} r={3 + COUNT[i] / 70} fill="var(--amber)" fillOpacity={0.85} style={{ transition: "cx .2s" }} />
          </g>
        ))}
        <text x={S / 2 + 10} y={S - 2} fontSize={9} fill="var(--bone50)" textAnchor="middle">
          stated confidence →
        </text>
      </svg>
      <Stats
        items={[
          { l: "ECE", v: `${(ece * 100).toFixed(1)}%`, tone: ece < 0.035 ? "good" : "bad" },
          { l: "avg confidence", v: `${(avgConf * 100).toFixed(0)}%` },
          { l: "avg accuracy", v: `${(avgAcc * 100).toFixed(0)}%` },
        ]}
      />
    </Frame>
  );
}

/* ───────────── pass@k ───────────── */

function choose(n: number, k: number) {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
}
const passAt = (n: number, c: number, k: number) => (n - c < k ? 1 : 1 - choose(n - c, k) / choose(n, k));

export function PassAtK() {
  const [n, setN] = useState(20);
  const [c, setC] = useState(3);
  const [k, setK] = useState(5);
  const cc = Math.min(c, n);
  const kk = Math.min(k, n);
  const vals = Array.from({ length: n }, (_, i) => passAt(n, cc, i + 1));
  const W = 600;
  const H = 140;
  const bw = (W - 20) / n;

  return (
    <Frame
      kicker="calc"
      title="pass@k from n samples"
      caption="Sample the model n times on one task, count c correct. pass@k is the chance that at least one of k random attempts succeeds, estimated without bias as 1 − C(n−c, k) / C(n, k). A task the model solves 15% of the time looks 'mostly solved' at pass@10. Always say which k you mean."
    >
      <div className={s.controls}>
        <Slider label="samples n" value={n} min={2} max={50} onChange={setN} />
        <Slider label="correct c" value={cc} min={0} max={n} onChange={setC} />
        <Slider label="k" value={kk} min={1} max={n} onChange={setK} />
      </div>
      <svg className={s.svg} viewBox={`0 0 ${W} ${H + 16}`} role="img" aria-label="pass at k chart">
        <line x1={10} x2={W - 10} y1={H} y2={H} stroke="var(--hair2)" />
        {vals.map((v, i) => (
          <rect
            key={i}
            x={10 + i * bw + 1}
            y={H - v * (H - 10)}
            width={Math.max(1, bw - 2)}
            height={v * (H - 10)}
            fill={i + 1 === kk ? "var(--amber)" : "var(--bone32)"}
          />
        ))}
        <text x={10} y={H + 13} fontSize={9} fill="var(--bone50)">
          k=1
        </text>
        <text x={W - 10} y={H + 13} fontSize={9} fill="var(--bone50)" textAnchor="end">
          k={n}
        </text>
      </svg>
      <Stats
        items={[
          { l: "solve rate c/n", v: `${Math.round((cc / n) * 100)}%` },
          { l: "pass@1", v: `${(passAt(n, cc, 1) * 100).toFixed(0)}%` },
          { l: `pass@${kk}`, v: `${(passAt(n, cc, kk) * 100).toFixed(0)}%`, tone: "good" },
        ]}
      />
    </Frame>
  );
}

/* ───────────── n-gram contamination check ───────────── */

const BENCH =
  "A train leaves the station at 4 pm travelling at 60 km per hour. A second train leaves the same station at 5 pm travelling at 90 km per hour on the same track. At what time does the second train catch up?";
const SCRAPED =
  "lol this one was on my homework last week. a train leaves the station at 4 pm travelling at 60 km per hour and a second train leaves the same station at 5 pm travelling at 90 km per hour. answer is 7 pm, the gap is 60 km and it closes at 30 km per hour. you're welcome";

const toks = (t: string) => t.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter(Boolean);

export function NgramOverlap() {
  const [n, setN] = useState(8);
  const [doc, setDoc] = useState(SCRAPED);
  const res = useMemo(() => {
    const b = toks(BENCH);
    const d = toks(doc);
    const set = new Set<string>();
    for (let i = 0; i + n <= d.length; i++) set.add(d.slice(i, i + n).join(" "));
    const hitWord = new Array(b.length).fill(false);
    let hits = 0;
    let total = 0;
    for (let i = 0; i + n <= b.length; i++) {
      total++;
      if (set.has(b.slice(i, i + n).join(" "))) {
        hits++;
        for (let j = i; j < i + n; j++) hitWord[j] = true;
      }
    }
    return { b, hitWord, frac: total ? hits / total : 0 };
  }, [n, doc]);

  return (
    <Frame
      kicker="tool"
      title="does the training data contain the test?"
      caption="Slide every n-word window of the benchmark item across the scraped document and count exact matches. Highlighted words appear inside a shared n-gram. Edit the document yourself: rephrase it and watch exact matching miss what a human spots instantly. That's why n-gram checks are the floor, not the ceiling."
    >
      <Slider label="n-gram length" value={n} min={3} max={13} onChange={setN} />
      <div>
        <span className={`${s.mono} ${s.dim}`} style={{ fontSize: "max(var(--fig-min, 0px), 11px)" }}>
          BENCHMARK ITEM
        </span>
        <p style={{ margin: "6px 0 0", fontSize: 14, lineHeight: 1.7 }}>
          {res.b.map((w, i) => (
            <span
              key={i}
              style={{
                background: res.hitWord[i] ? "rgba(255, 79, 109,.28)" : "transparent",
                color: res.hitWord[i] ? "var(--bone)" : "var(--bone72)",
                padding: "1px 0",
              }}
            >
              {w}{" "}
            </span>
          ))}
        </p>
      </div>
      <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <span className={`${s.mono} ${s.dim}`} style={{ fontSize: "max(var(--fig-min, 0px), 11px)" }}>
          SCRAPED WEB PAGE (editable)
        </span>
        <textarea
          value={doc}
          onChange={(e) => setDoc(e.target.value)}
          rows={4}
          style={{
            width: "100%",
            boxSizing: "border-box",
            resize: "vertical",
            background: "var(--night)",
            color: "var(--bone72)",
            border: "1px solid var(--hair2)",
            padding: 10,
            font: "400 13px/1.55 var(--t-mono)",
          }}
        />
      </label>
      <Stats
        items={[
          { l: `${n}-grams matched`, v: `${Math.round(res.frac * 100)}%`, tone: res.frac > 0.1 ? "bad" : "good" },
          { l: "verdict", v: res.frac > 0.5 ? "contaminated" : res.frac > 0.1 ? "suspicious" : "looks clean", tone: res.frac > 0.1 ? "bad" : "good" },
        ]}
      />
    </Frame>
  );
}

/* ───────────── EEG leakage: random vs subject split ───────────── */

const SUBJ = 6;
const WINS = 10;
const SUBJ_COLORS = ["#ffb000", "#7fd1ff", "#9be36a", "#ff8fb1", "#c9a4ff", "#8af0c9"];

export function LeakageSplit() {
  const [mode, setMode] = useState<"random" | "subject">("random");
  const test = useMemo(() => {
    const r = rng(5);
    return Array.from({ length: SUBJ }, (_, si) =>
      Array.from({ length: WINS }, () => (mode === "random" ? r() < 0.2 : si >= 4)),
    );
  }, [mode]);
  const testSubjects = test.filter((row) => row.some(Boolean)).length;
  const seen = test.filter((row) => row.some(Boolean) && row.some((t) => !t)).length;

  return (
    <Frame
      kicker="fig"
      title="same data, two ways to split it"
      caption="Each row is one person; each square is a 2-second EEG window. With a random split, every test person also has windows in training, so the model can recognise the person instead of the mental state. Split by subject and the score drops to what you'd actually get on a stranger. (Accuracies are illustrative of the typical gap.)"
    >
      <Seg
        label="split"
        value={mode}
        onChange={setMode}
        options={[
          { v: "random", l: "random windows" },
          { v: "subject", l: "by subject" },
        ]}
      />
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        {test.map((row, si) => (
          <div key={si} style={{ display: "flex", gap: 4, alignItems: "center" }}>
            <span className={s.mono} style={{ width: 34, fontSize: "max(var(--fig-min, 0px), 10px)", color: "var(--bone50)" }}>
              S{si + 1}
            </span>
            {row.map((isTest, wi) => (
              <span
                key={wi}
                title={isTest ? "test" : "train"}
                style={{
                  flex: "1 1 0",
                  maxWidth: 36,
                  height: 18,
                  background: isTest ? "transparent" : SUBJ_COLORS[si],
                  opacity: isTest ? 1 : 0.55,
                  border: isTest ? `2px solid ${SUBJ_COLORS[si]}` : "2px solid transparent",
                  boxSizing: "border-box",
                }}
              />
            ))}
          </div>
        ))}
        <span className={`${s.mono} ${s.dim}`} style={{ fontSize: "max(var(--fig-min, 0px), 10px)", marginTop: 4 }}>
          filled = train · outlined = test
        </span>
      </div>
      <Stats
        items={[
          { l: "test people also in train", v: `${seen}/${testSubjects}`, tone: seen ? "bad" : "good" },
          { l: "reported accuracy", v: mode === "random" ? "95%" : "63%", tone: mode === "random" ? "bad" : undefined },
          { l: "what it measures", v: mode === "random" ? "who you are" : "what you feel", tone: mode === "random" ? "bad" : "good" },
        ]}
      />
    </Frame>
  );
}

/* ───────────── Retry storms: backoff + jitter ───────────── */

type Strat = "instant" | "fixed" | "exp" | "jitter";

export function BackoffViz() {
  const [strat, setStrat] = useState<Strat>("exp");
  const CLIENTS = 24;
  const T = 32;
  const attempts = useMemo(() => {
    const r = rng(9);
    return Array.from({ length: CLIENTS }, () => {
      const out: number[] = [];
      let t = r() * 0.4;
      for (let a = 0; a < 8 && t < T; a++) {
        out.push(t);
        const base = strat === "instant" ? 0.25 : strat === "fixed" ? 2 : Math.min(16, Math.pow(2, a) * 0.5);
        t += strat === "jitter" ? r() * base * 2 : base;
      }
      return out;
    });
  }, [strat]);
  const perSec = Array.from({ length: T }, (_, sec) => attempts.flat().filter((t) => t >= sec && t < sec + 1).length);
  const peak = Math.max(...perSec);
  const W = 600;
  const rowH = 5;
  const H = CLIENTS * rowH + 70;
  const x = (t: number) => 10 + (t / T) * (W - 20);

  return (
    <Frame
      kicker="fig"
      title={`${CLIENTS} clients, one flaky dependency`}
      caption="The service hiccups at t=0 and every client retries. Retry instantly and you build a wall of traffic exactly when the service is weakest. Fixed delays just move the wall. Exponential backoff spreads it out, but clients that failed together still retry together. Jitter randomises each wait so the herd scatters."
    >
      <Seg
        label="retry strategy"
        value={strat}
        onChange={setStrat}
        options={[
          { v: "instant", l: "instant" },
          { v: "fixed", l: "fixed 2s" },
          { v: "exp", l: "exponential" },
          { v: "jitter", l: "exp + jitter" },
        ]}
      />
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="retry timeline">
        {attempts.map((row, ci) =>
          row.map((t, ai) => <rect key={`${ci}-${ai}`} x={x(t)} y={ci * rowH} width={3} height={rowH - 1} fill="var(--amber)" fillOpacity={0.4 + ai * 0.08} />),
        )}
        {perSec.map((v, sec) => (
          <rect
            key={sec}
            x={x(sec) + 1}
            y={H - 18 - (v / Math.max(peak, 1)) * 40}
            width={(W - 20) / T - 2}
            height={(v / Math.max(peak, 1)) * 40}
            fill={v > CLIENTS * 0.6 ? "#ff4f6d" : "var(--bone32)"}
          />
        ))}
        {[0, 8, 16, 24, 32].map((t) => (
          <text key={t} x={x(t)} y={H - 4} fontSize={9} fill="var(--bone50)" textAnchor="middle">
            {t}s
          </text>
        ))}
      </svg>
      <Stats
        items={[
          { l: "peak req / sec", v: peak, tone: peak > CLIENTS * 0.6 ? "bad" : "good" },
          { l: "total attempts", v: attempts.flat().length },
        ]}
      />
    </Frame>
  );
}

/* ───────────── Batching vs latency on one GPU ───────────── */

export function BatchThroughput() {
  const [batch, setBatch] = useState(16);
  const [ctx, setCtx] = useState(4);
  const GPU = 80;
  const MODEL = 15; // 7B in fp16, roughly
  const KV_PER_TOKEN_MB = 0.5;
  const kv = (batch * ctx * 1024 * KV_PER_TOKEN_MB) / 1024; // GB
  const used = MODEL + kv;
  const oom = used > GPU;
  // decode step: memory-bound (flat) until compute catches up
  const step = 22 + Math.max(0, batch - 48) * 0.55 + batch * 0.08; // ms
  const perUser = 1000 / step;
  const total = perUser * batch;
  const maxBatch = Math.floor(((GPU - MODEL) * 1024) / (ctx * 1024 * KV_PER_TOKEN_MB));

  return (
    <Frame
      kicker="calc"
      title="one 80 GB GPU, a 7B model"
      caption="Decoding is limited by memory bandwidth, not maths: reading the weights once costs about the same whether 1 or 40 requests ride along. So batching is nearly free throughput, until the KV cache (which grows with batch × context length) runs out of memory. Longer contexts shrink the batch you can afford."
    >
      <div className={s.controls}>
        <Slider label="concurrent requests" value={batch} min={1} max={128} onChange={setBatch} />
        <Slider label="context (k tokens)" value={ctx} min={1} max={32} onChange={setCtx} format={(v) => `${v}k`} />
      </div>
      <div style={{ height: 22, display: "flex", border: "1px solid var(--hair2)", background: "var(--night)" }} aria-label="GPU memory">
        <span style={{ width: `${(MODEL / GPU) * 100}%`, background: "var(--bone32)" }} title="weights" />
        <span style={{ width: `${Math.min(100 - (MODEL / GPU) * 100, (kv / GPU) * 100)}%`, background: oom ? "#ff4f6d" : "var(--amber)", transition: "width .2s" }} title="kv cache" />
      </div>
      <span className={`${s.mono} ${s.dim}`} style={{ fontSize: "max(var(--fig-min, 0px), 10px)" }}>
        grey = weights {MODEL} GB · {oom ? "red" : "amber"} = KV cache {kv.toFixed(1)} GB · max batch at {ctx}k ≈ {maxBatch}
      </span>
      <Stats
        items={[
          { l: "tok/s per user", v: oom ? "—" : perUser.toFixed(0) },
          { l: "tok/s total", v: oom ? "OOM" : total.toFixed(0), tone: oom ? "bad" : "good" },
          { l: "gpu memory", v: `${used.toFixed(0)} / ${GPU} GB`, tone: oom ? "bad" : undefined },
        ]}
      />
    </Frame>
  );
}
