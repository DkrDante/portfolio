"use client";

import { useMemo, useRef, useState } from "react";
import { Btn, Frame, Seg, Slider, Stats, s, useTicker } from "./ui";

/* ───────────── Token bucket playground ───────────── */

type Hit = { ok: boolean; id: number };

export function TokenBucket() {
  const [cap, setCap] = useState(8);
  const [rate, setRate] = useState(2); // tokens per second
  const [tokens, setTokens] = useState(8);
  const [auto, setAuto] = useState(false);
  const [hits, setHits] = useState<Hit[]>([]);
  const n = useRef(0);
  const acc = useRef(0);
  // live count in a ref so bursts and refills are decided in one pass
  const live = useRef(8);

  const TICK = 100;
  const ref = useTicker(() => {
    acc.current += (rate * TICK) / 1000;
    if (acc.current >= 1) {
      const add = Math.floor(acc.current);
      acc.current -= add;
      live.current = Math.min(cap, live.current + add);
      setTokens(live.current);
    }
    if (auto && Math.random() < 0.45) fire(1);
  }, TICK);

  function fire(count: number) {
    let left = live.current;
    const out: Hit[] = [];
    for (let i = 0; i < count; i++) {
      const ok = left >= 1;
      if (ok) left -= 1;
      out.push({ ok, id: n.current++ });
    }
    live.current = left;
    setTokens(left);
    setHits((h) => [...h, ...out].slice(-48));
  }

  const ok = hits.filter((h) => h.ok).length;
  const no = hits.length - ok;

  return (
    <div ref={ref}>
      <Frame
        kicker="sim"
        title="token bucket"
        live={auto ? "traffic on" : false}
        caption="Each request spends one token. Tokens drip back in at a fixed rate, up to the bucket's capacity. Capacity sets how big a burst you forgive; refill rate sets the long-run average you allow."
      >
        <div className={s.controls}>
          <Slider
            label="capacity"
            value={cap}
            min={1}
            max={16}
            onChange={(v) => {
              setCap(v);
              live.current = Math.min(v, live.current);
              setTokens(live.current);
            }}
          />
          <Slider label="refill / sec" value={rate} min={0.5} max={8} step={0.5} onChange={setRate} />
        </div>

        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }} aria-label={`${tokens} of ${cap} tokens`}>
          {Array.from({ length: cap }, (_, i) => (
            <span
              key={i}
              style={{
                width: 22,
                height: 22,
                border: "1px solid var(--hair2)",
                background: i < tokens ? "var(--amber)" : "transparent",
                transition: "background .2s",
              }}
            />
          ))}
        </div>

        <div className={s.controls}>
          <Btn amber onClick={() => fire(1)}>
            send 1
          </Btn>
          <Btn onClick={() => fire(10)}>burst ×10</Btn>
          <Btn onClick={() => setAuto((a) => !a)}>{auto ? "stop traffic" : "random traffic"}</Btn>
          <Btn
            onClick={() => {
              setHits([]);
              live.current = cap;
              setTokens(cap);
            }}
          >
            reset
          </Btn>
        </div>

        <div
          style={{ display: "flex", gap: 3, flexWrap: "wrap", minHeight: 14 }}
          aria-label="recent requests"
        >
          {hits.map((h) => (
            <span
              key={h.id}
              title={h.ok ? "200 OK" : "429 Too Many Requests"}
              style={{
                width: 8,
                height: 14,
                background: h.ok ? "var(--amber)" : "#ff4f6d",
                opacity: h.ok ? 1 : 0.85,
              }}
            />
          ))}
        </div>

        <Stats
          items={[
            { l: "tokens", v: `${tokens}/${cap}` },
            { l: "200 ok", v: ok, tone: "good" },
            { l: "429 rejected", v: no, tone: no ? "bad" : undefined },
          ]}
        />
      </Frame>
    </div>
  );
}

/* ───────────── Fixed vs sliding window vs bucket ───────────── */

// request timestamps in seconds over a 40s timeline; note the burst around t=10
const TIMES = [
  1.2, 8.3, 8.9, 9.3, 9.6, 9.8, 10.1, 10.3, 10.5, 10.8, 11.2, 11.6, 13.5, 15.1, 17.8, 19.0, 21.4, 23.3,
  25.0, 26.2, 28.8, 29.4, 29.7, 30.2, 30.4, 30.9, 33.0, 36.4, 38.1,
];
const LIMIT = 5;
const WIN = 10;

type Algo = "fixed" | "sliding" | "bucket";

function decide(algo: Algo): boolean[] {
  const out: boolean[] = [];
  if (algo === "fixed") {
    const counts: Record<number, number> = {};
    for (const t of TIMES) {
      const w = Math.floor(t / WIN);
      counts[w] = counts[w] || 0;
      const ok = counts[w] < LIMIT;
      if (ok) counts[w]++;
      out.push(ok);
    }
  } else if (algo === "sliding") {
    const accepted: number[] = [];
    for (const t of TIMES) {
      const inWin = accepted.filter((a) => a > t - WIN).length;
      const ok = inWin < LIMIT;
      if (ok) accepted.push(t);
      out.push(ok);
    }
  } else {
    let tokens = LIMIT;
    let last = 0;
    const refill = LIMIT / WIN;
    for (const t of TIMES) {
      tokens = Math.min(LIMIT, tokens + (t - last) * refill);
      last = t;
      const ok = tokens >= 1;
      if (ok) tokens -= 1;
      out.push(ok);
    }
  }
  return out;
}

function worstWindow(acc: boolean[]) {
  let worst = 0;
  const ts = TIMES.filter((_, i) => acc[i]);
  for (let i = 0; i < ts.length; i++) {
    const c = ts.filter((t) => t >= ts[i] && t < ts[i] + WIN).length;
    worst = Math.max(worst, c);
  }
  return worst;
}

export function LimiterCompare() {
  const [algo, setAlgo] = useState<Algo>("fixed");
  const acc = useMemo(() => decide(algo), [algo]);
  const W = 640;
  const H = 120;
  const x = (t: number) => 10 + (t / 40) * (W - 20);
  const worst = worstWindow(acc);

  return (
    <Frame
      kicker="fig"
      title={`limit: ${LIMIT} requests / ${WIN}s`}
      caption={
        algo === "fixed"
          ? "Fixed windows reset on the clock. A client who bunches requests at the end of one window and the start of the next gets double the limit through in about one second."
          : algo === "sliding"
            ? "A sliding window asks 'how many in the last 10 seconds?' at every request. No boundary trick works, at the cost of remembering timestamps."
            : "A token bucket with capacity 5 refilling at 0.5/s. It smooths bursts instead of counting them, and stores two numbers per client."
      }
    >
      <Seg
        label="algorithm"
        value={algo}
        onChange={setAlgo}
        options={[
          { v: "fixed", l: "fixed window" },
          { v: "sliding", l: "sliding window" },
          { v: "bucket", l: "token bucket" },
        ]}
      />
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="request timeline">
        {algo === "fixed" &&
          [0, 1, 2, 3].map((w) => (
            <g key={w}>
              <rect
                x={x(w * WIN)}
                y={14}
                width={x(WIN) - x(0)}
                height={70}
                fill={w % 2 ? "rgba(243, 234, 216,0.03)" : "transparent"}
              />
              <text x={x(w * WIN) + 4} y={26} fontSize={10} fill="var(--bone50)">
                window {w + 1}
              </text>
            </g>
          ))}
        {algo === "fixed" && (
          <rect
            x={x(8.0)}
            y={10}
            width={x(11.4) - x(8.0)}
            height={78}
            fill="none"
            stroke="#ff4f6d"
            strokeDasharray="3 3"
          />
        )}
        <line x1={x(0)} x2={x(40)} y1={84} y2={84} stroke="var(--hair2)" />
        {TIMES.map((t, i) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={acc[i] ? 44 : 60} y2={84} stroke={acc[i] ? "var(--amber)" : "#ff4f6d"} />
            <circle cx={x(t)} cy={acc[i] ? 44 : 60} r={3.5} fill={acc[i] ? "var(--amber)" : "#ff4f6d"} />
          </g>
        ))}
        {[0, 10, 20, 30, 40].map((t) => (
          <text key={t} x={x(t)} y={104} fontSize={10} fill="var(--bone50)" textAnchor="middle">
            {t}s
          </text>
        ))}
      </svg>
      <Stats
        items={[
          { l: "accepted", v: acc.filter(Boolean).length, tone: "good" },
          { l: "rejected", v: acc.filter((a) => !a).length },
          {
            l: "worst 10s window",
            v: `${worst} / ${LIMIT}`,
            tone: worst > LIMIT ? "bad" : "good",
          },
        ]}
      />
    </Frame>
  );
}
