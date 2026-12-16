"use client";

import { useRef, useState } from "react";
import { Btn, Frame, Seg, Slider, Stats, rng, s, useTicker } from "./ui";

/* ───────────── LRU / FIFO cache ───────────── */

const KEYS = ["/home", "/menu", "/cart", "/profile", "/search", "/offers", "/help", "/about"];
// popularity falls off like real traffic: a few pages get most of the hits
const WEIGHTS = KEYS.map((_, i) => 1 / Math.pow(i + 1, 1.1));
const WSUM = WEIGHTS.reduce((a, b) => a + b, 0);
const HIT_MS = 2;
const MISS_MS = 90;

function pick(r: number) {
  let x = r * WSUM;
  for (let i = 0; i < KEYS.length; i++) {
    x -= WEIGHTS[i];
    if (x <= 0) return KEYS[i];
  }
  return KEYS[KEYS.length - 1];
}

export function CacheSim() {
  const [cap, setCap] = useState(3);
  const [policy, setPolicy] = useState<"lru" | "fifo">("lru");
  const [slots, setSlots] = useState<string[]>([]);
  const [stats, setStats] = useState({ hit: 0, miss: 0 });
  const [last, setLast] = useState<{ k: string; hit: boolean } | null>(null);
  const [auto, setAuto] = useState(false);
  const rand = useRef(rng(11));

  const live = useRef<string[]>([]);
  const get = (k: string) => {
    const sl = live.current;
    const hit = sl.includes(k);
    const next = hit ? (policy === "lru" ? [k, ...sl.filter((x) => x !== k)] : sl) : [k, ...sl].slice(0, cap);
    live.current = next;
    setSlots(next);
    setLast({ k, hit });
    setStats((st) => ({ hit: st.hit + (hit ? 1 : 0), miss: st.miss + (hit ? 0 : 1) }));
  };

  const ref = useTicker(() => get(pick(rand.current())), 450, auto);

  const total = stats.hit + stats.miss;
  const ratio = total ? stats.hit / total : 0;
  const avg = total ? (stats.hit * HIT_MS + stats.miss * MISS_MS) / total : 0;

  const reset = (c = cap, p = policy) => {
    setCap(c);
    setPolicy(p);
    live.current = [];
    setSlots([]);
    setStats({ hit: 0, miss: 0 });
    setLast(null);
  };

  return (
    <div ref={ref}>
      <Frame
        kicker="sim"
        title={`${policy} cache · ${cap} slots`}
        live={auto ? "traffic on" : false}
        caption="Requests follow a long tail: /home and /menu are hot, /about is visited by roughly nobody and your mum. Watch how few slots it takes to catch most of the traffic, and how LRU beats FIFO by keeping the hot keys warm."
      >
        <div className={s.controls}>
          <Slider label="cache slots" value={cap} min={1} max={6} onChange={(v) => reset(v)} />
          <Seg
            label="eviction policy"
            value={policy}
            onChange={(p) => reset(cap, p)}
            options={[
              { v: "lru", l: "LRU" },
              { v: "fifo", l: "FIFO" },
            ]}
          />
          <Btn amber onClick={() => setAuto((a) => !a)}>
            {auto ? "stop traffic" : "start traffic"}
          </Btn>
        </div>

        <div className={s.controls} style={{ gap: 6 }}>
          {KEYS.map((k) => (
            <Btn key={k} onClick={() => get(k)}>
              GET {k}
            </Btn>
          ))}
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <span className={`${s.mono} ${s.dim}`} style={{ fontSize: "max(var(--fig-min, 0px), 11px)" }}>
            {policy === "lru" ? "most recent →" : "newest →"}
          </span>
          {Array.from({ length: cap }, (_, i) => {
            const k = slots[i];
            const flash = last && k === last.k;
            return (
              <span
                key={i}
                className={s.mono}
                style={{
                  minWidth: 74,
                  padding: "8px 10px",
                  fontSize: 12,
                  textAlign: "center",
                  border: "1px solid var(--hair2)",
                  background: flash ? (last!.hit ? "var(--amber)" : "rgba(255, 79, 109,.25)") : "var(--night)",
                  color: flash && last!.hit ? "var(--ink)" : k ? "var(--bone)" : "var(--bone32)",
                  transition: "background .25s",
                }}
              >
                {k ?? "empty"}
              </span>
            );
          })}
        </div>

        <p className={s.mono} style={{ margin: 0, fontSize: 12, minHeight: 18, color: "var(--bone72)" }}>
          {last
            ? last.hit
              ? `HIT  ${last.k}  ${HIT_MS}ms  (served from memory)`
              : `MISS ${last.k}  ${MISS_MS}ms  (went to the database, stored the result)`
            : "click a GET or start traffic"}
        </p>

        <Stats
          items={[
            { l: "hit ratio", v: `${Math.round(ratio * 100)}%`, tone: ratio > 0.6 ? "good" : undefined },
            { l: "avg latency", v: `${avg.toFixed(0)}ms` },
            { l: "requests", v: total },
          ]}
        />
      </Frame>
    </div>
  );
}

/* ───────────── Load balancer ───────────── */

type Strat = "rr" | "random" | "least";
const BASE = [700, 700, 2400]; // server 3 is the old box in the corner
const TICK = 100;

type Job = { end: number; start: number };

export function LoadBalancerSim() {
  const [strat, setStrat] = useState<Strat>("rr");
  const [rate, setRate] = useState(4); // requests per second
  const [, force] = useState(0);
  const st = useRef({
    t: 0,
    rr: 0,
    servers: BASE.map(() => [] as Job[]),
    served: BASE.map(() => 0),
    lat: [] as number[],
    rand: rng(3),
    acc: 0,
  });

  const reset = (next: Strat) => {
    setStrat(next);
    st.current = { t: 0, rr: 0, servers: BASE.map(() => []), served: BASE.map(() => 0), lat: [], rand: rng(3), acc: 0 };
    force((x) => x + 1);
  };

  const ref = useTicker(() => {
    const S = st.current;
    S.t += TICK;
    // finish jobs
    S.servers = S.servers.map((jobs) =>
      jobs.filter((j) => {
        if (j.end <= S.t) {
          S.lat.push(j.end - j.start);
          return false;
        }
        return true;
      }),
    );
    S.lat = S.lat.slice(-60);
    // arrivals
    S.acc += (rate * TICK) / 1000;
    while (S.acc >= 1) {
      S.acc -= 1;
      let target = 0;
      if (strat === "rr") target = S.rr++ % BASE.length;
      else if (strat === "random") target = Math.floor(S.rand() * BASE.length);
      else
        target = S.servers.reduce(
          (best, jobs, i) => (jobs.length < S.servers[best].length ? i : best),
          0,
        );
      const busy = S.servers[target].length;
      // a busier box is a slower box
      const dur = BASE[target] * (1 + 0.3 * busy);
      S.servers[target].push({ start: S.t, end: S.t + dur });
      S.served[target]++;
    }
    force((x) => x + 1);
  }, TICK);

  const S = st.current;
  const sorted = [...S.lat].sort((a, b) => a - b);
  const p95 = sorted.length ? sorted[Math.floor(sorted.length * 0.95)] : 0;
  const avg = sorted.length ? sorted.reduce((a, b) => a + b, 0) / sorted.length : 0;

  return (
    <div ref={ref}>
      <Frame
        kicker="sim"
        title="three servers, one of them old"
        live="live traffic"
        caption="Servers 1 and 2 are fast. Server 3 is a 2400ms box someone promised to retire last quarter. Round robin feeds it a fair share anyway; least-connections notices it's slow because work piles up there, and quietly routes around it."
      >
        <div className={s.controls}>
          <Seg
            label="strategy"
            value={strat}
            onChange={reset}
            options={[
              { v: "rr", l: "round robin" },
              { v: "random", l: "random" },
              { v: "least", l: "least conn" },
            ]}
          />
          <Slider label="req / sec" value={rate} min={1} max={8} onChange={setRate} />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {S.servers.map((jobs, i) => (
            <div
              key={i}
              style={{ display: "grid", gridTemplateColumns: "92px minmax(0,1fr) 54px", gap: 10, alignItems: "center" }}
            >
              <span className={s.mono} style={{ fontSize: "max(var(--fig-min, 0px), 11px)", color: i === 2 ? "#ff4f6d" : "var(--bone72)" }}>
                srv-{i + 1} {i === 2 ? "(slow)" : ""}
              </span>
              <div style={{ display: "flex", gap: 2, height: 18, overflow: "hidden" }}>
                {jobs.slice(0, 40).map((j, k) => (
                  <span
                    key={k}
                    style={{
                      width: 8,
                      flex: "0 0 8px",
                      background: i === 2 ? "#ff4f6d" : "var(--amber)",
                      opacity: 0.35 + 0.65 * Math.max(0, Math.min(1, (j.end - S.t) / (j.end - j.start))),
                    }}
                  />
                ))}
              </div>
              <span className={s.mono} style={{ fontSize: "max(var(--fig-min, 0px), 11px)", color: "var(--bone50)", textAlign: "right" }}>
                {jobs.length} open
              </span>
            </div>
          ))}
        </div>

        <Stats
          items={[
            { l: "avg latency", v: `${(avg / 1000).toFixed(2)}s` },
            { l: "p95 latency", v: `${(p95 / 1000).toFixed(2)}s`, tone: p95 > 4000 ? "bad" : p95 ? "good" : undefined },
            { l: "share to srv-3", v: `${Math.round((S.served[2] / Math.max(1, S.served.reduce((a, b) => a + b, 0))) * 100)}%` },
          ]}
        />
      </Frame>
    </div>
  );
}

/* ───────────── Index vs full scan ───────────── */

const ROWS_PER_PAGE = 100;
const FANOUT = 300;
const PAGE_MS = 0.1;

function fmt(n: number) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(n >= 1e10 ? 0 : 1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(n >= 1e4 ? 0 : 1)}k`;
  return String(Math.round(n));
}
function ms(x: number) {
  if (x >= 60000) return `${(x / 60000).toFixed(1)} min`;
  if (x >= 1000) return `${(x / 1000).toFixed(1)} s`;
  return `${x < 10 ? x.toFixed(1) : Math.round(x)} ms`;
}

export function IndexDepth() {
  const [exp, setExp] = useState(6); // log10 rows
  const rows = Math.pow(10, exp);
  const scan = Math.ceil(rows / ROWS_PER_PAGE);
  const depth = Math.max(1, Math.ceil(Math.log(rows / ROWS_PER_PAGE) / Math.log(FANOUT))) + 1;
  const maxLog = Math.log10(1e7);
  const bar = (v: number) => `${Math.min(100, Math.max(2, (Math.log10(Math.max(1, v)) / maxLog) * 100))}%`;

  return (
    <Frame
      kicker="calc"
      title="WHERE email = 'tony@starkindustries.com'"
      caption={`Pages read to find one row. A full scan touches every page; a B-tree with ~${FANOUT} keys per node only walks root → branch → leaf. Each extra level multiplies capacity by ${FANOUT}, which is why depth barely moves while the table grows a millionfold.`}
    >
      <Slider label="rows in table" value={exp} min={3} max={10} step={0.5} onChange={setExp} format={() => fmt(rows)} />

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {[
          { l: "full table scan", v: scan, c: "#ff4f6d" },
          { l: "b-tree index", v: depth, c: "var(--amber)" },
        ].map((r) => (
          <div key={r.l} style={{ display: "grid", gridTemplateColumns: "120px minmax(0,1fr)", gap: 10, alignItems: "center" }}>
            <span className={s.mono} style={{ fontSize: "max(var(--fig-min, 0px), 11px)", color: "var(--bone72)" }}>
              {r.l}
            </span>
            <div style={{ position: "relative", height: 22, background: "var(--night)", border: "1px solid var(--hair)" }}>
              <span style={{ position: "absolute", inset: "0 auto 0 0", width: bar(r.v), background: r.c, transition: "width .3s var(--ease)" }} />
              <span className={s.mono} style={{ position: "absolute", right: 8, top: 4, fontSize: "max(var(--fig-min, 0px), 11px)", color: "var(--bone)" }}>
                {fmt(r.v)} {r.v === 1 ? "page" : "pages"}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 6, alignItems: "flex-end", flexWrap: "wrap" }} aria-label={`index depth ${depth}`}>
        {Array.from({ length: depth }, (_, lvl) => (
          <div key={lvl} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
            <div style={{ display: "flex", gap: 2 }}>
              {Array.from({ length: Math.min(9, Math.pow(3, lvl)) }, (_, k) => (
                <span
                  key={k}
                  style={{
                    width: 10,
                    height: 10,
                    background: k === Math.floor(Math.min(9, Math.pow(3, lvl)) / 2) ? "var(--amber)" : "var(--hair2)",
                  }}
                />
              ))}
            </div>
            <span className={s.mono} style={{ fontSize: "max(var(--fig-min, 0px), 10px)", color: "var(--bone50)" }}>
              {lvl === 0 ? "root" : lvl === depth - 1 ? "leaf" : "branch"}
            </span>
          </div>
        ))}
      </div>

      <Stats
        items={[
          { l: "scan ≈", v: ms(scan * PAGE_MS * 0.2), tone: "bad" },
          { l: "index ≈", v: ms(depth * PAGE_MS), tone: "good" },
          { l: "tree depth", v: depth },
        ]}
      />
    </Frame>
  );
}
