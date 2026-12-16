"use client";

import { useMemo, useState } from "react";
import { Frame, Seg, Slider, Stats, s } from "./ui";

/* ───────────── Embedding map ───────────── */

type Pt = { w: string; a: number; r: number; g: string };
// angle in degrees, radius 0..1. Cosine similarity only cares about the angle.
const PTS: Pt[] = [
  { w: "mango", a: 18, r: 0.82, g: "fruit" },
  { w: "banana", a: 30, r: 0.7, g: "fruit" },
  { w: "guava", a: 8, r: 0.62, g: "fruit" },
  { w: "apple", a: 62, r: 0.9, g: "both" },
  { w: "laptop", a: 104, r: 0.75, g: "tech" },
  { w: "keyboard", a: 118, r: 0.88, g: "tech" },
  { w: "iphone", a: 92, r: 0.66, g: "tech" },
  { w: "iron man", a: 168, r: 0.8, g: "hero" },
  { w: "thor", a: 186, r: 0.7, g: "hero" },
  { w: "hulk", a: 200, r: 0.86, g: "hero" },
  { w: "hammer", a: 222, r: 0.6, g: "hero" },
  { w: "chai", a: 290, r: 0.84, g: "drink" },
  { w: "coffee", a: 304, r: 0.72, g: "drink" },
  { w: "nimbu pani", a: 322, r: 0.6, g: "drink" },
];
const rad = (d: number) => (d * Math.PI) / 180;
const cos = (a: Pt, b: Pt) => Math.cos(rad(a.a - b.a));

export function EmbeddingMap() {
  const [q, setQ] = useState("apple");
  const query = PTS.find((p) => p.w === q)!;
  const ranked = useMemo(
    () =>
      PTS.filter((p) => p.w !== q)
        .map((p) => ({ p, sim: cos(query, p) }))
        .sort((a, b) => b.sim - a.sim),
    [q, query],
  );
  const top = ranked.slice(0, 3);
  const S = 300;
  const c = S / 2;
  const R = 130;
  const xy = (p: Pt) => [c + Math.cos(rad(p.a)) * p.r * R, c - Math.sin(rad(p.a)) * p.r * R];

  return (
    <Frame
      kicker="fig"
      title="a 2-d embedding space (real ones have ~1,000+ dims)"
      caption="Click any word to make it the query. Nearness is measured by angle from the origin (cosine similarity), not by distance, so a short arrow and a long arrow pointing the same way are 'the same meaning'. Notice where apple ended up: halfway between snacks and gadgets, because the internet can't decide either."
    >
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 300px) minmax(0, 1fr)", gap: 20, alignItems: "center" }} className="t-embed">
        <svg className={s.svg} viewBox={`0 0 ${S} ${S}`} role="img" aria-label={`embedding space with ${q} selected`}>
          <circle cx={c} cy={c} r={R} fill="none" stroke="var(--hair)" />
          <line x1={c - R} x2={c + R} y1={c} y2={c} stroke="var(--hair)" />
          <line x1={c} x2={c} y1={c - R} y2={c + R} stroke="var(--hair)" />
          {top.map(({ p }) => {
            const [x, y] = xy(p);
            return <line key={p.w} x1={c} y1={c} x2={x} y2={y} stroke="var(--amber)" strokeOpacity={0.4} />;
          })}
          {(() => {
            const [x, y] = xy(query);
            return <line x1={c} y1={c} x2={x} y2={y} stroke="var(--bone)" strokeWidth={1.5} />;
          })()}
          {PTS.map((p) => {
            const [x, y] = xy(p);
            const on = p.w === q;
            const near = top.some((t) => t.p.w === p.w);
            return (
              <g key={p.w} onClick={() => setQ(p.w)} style={{ cursor: "pointer" }} role="button" aria-label={p.w}>
                <circle cx={x} cy={y} r={14} fill="transparent" />
                <circle cx={x} cy={y} r={on ? 6 : 4} fill={on ? "var(--bone)" : near ? "var(--amber)" : "var(--bone32)"} />
                <text
                  x={x + (x > c ? 8 : -8)}
                  y={y + 3}
                  fontSize={10}
                  textAnchor={x > c ? "start" : "end"}
                  fill={on ? "var(--bone)" : near ? "var(--amber)" : "var(--bone50)"}
                >
                  {p.w}
                </text>
              </g>
            );
          })}
        </svg>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0 }}>
          <span className={`${s.mono} ${s.dim}`} style={{ fontSize: "max(var(--fig-min, 0px), 11px)" }}>
            NEAREST TO “{q.toUpperCase()}”
          </span>
          {ranked.slice(0, 5).map(({ p, sim }, i) => (
            <div key={p.w} style={{ display: "grid", gridTemplateColumns: "84px minmax(0,1fr) 40px", gap: 8, alignItems: "center" }}>
              <span className={s.mono} style={{ fontSize: 12, color: i < 3 ? "var(--amber)" : "var(--bone72)" }}>
                {p.w}
              </span>
              <span style={{ height: 6, background: "var(--night)", position: "relative" }}>
                <span
                  style={{
                    position: "absolute",
                    inset: "0 auto 0 0",
                    width: `${Math.max(0, sim) * 100}%`,
                    background: i < 3 ? "var(--amber)" : "var(--bone32)",
                    transition: "width .3s var(--ease)",
                  }}
                />
              </span>
              <span className={s.mono} style={{ fontSize: "max(var(--fig-min, 0px), 11px)", color: "var(--bone50)", textAlign: "right" }}>
                {sim.toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      </div>
      <style>{`@media (max-width: 640px){ .t-embed{ grid-template-columns: minmax(0,1fr) !important; } }`}</style>
    </Frame>
  );
}

/* ───────────── RAG pipeline ───────────── */

const CHUNKS = [
  "Rooms have Wi-Fi. The network is 'Hostel-5G'; the password is changed every semester and posted at the warden's office.",
  "Mess timings: breakfast 7:30–9:30, lunch 12:30–2:00, dinner 7:30–9:30. Sunday breakfast is served till 10:30.",
  "The main gate closes at 10:30 PM. Late entry needs a gate pass signed by the warden before 8 PM.",
  "Laundry is collected on Mondays and Thursdays and returned within two days.",
  "The library has free Wi-Fi and is open till midnight during exam weeks. Wi-Fi in the library needs your student ID.",
  "Visitors are allowed in the common room between 4 PM and 7 PM. Visitors cannot enter rooms.",
  "Pets are not allowed in the hostel, including fish tanks. The resident cat near block C is not hostel property.",
  "Electric kettles are allowed. Induction cooktops and heaters are not, and will be confiscated.",
];

const QS = [
  {
    q: "What time does the gate close?",
    scores: [0.21, 0.38, 0.86, 0.12, 0.29, 0.44, 0.08, 0.1],
    gold: 2,
    right: "The gate closes at 10:30 PM. For a late entry, get a gate pass signed by the warden before 8 PM. [c3]",
    wrong: "Most hostels close around 9 PM, so plan to be back by then.",
  },
  {
    q: "Is there Wi-Fi in my room?",
    scores: [0.71, 0.11, 0.09, 0.07, 0.79, 0.15, 0.06, 0.18],
    gold: 0,
    right: "Yes, rooms have Wi-Fi on 'Hostel-5G'. The password is posted at the warden's office each semester. [c1]",
    wrong: "Wi-Fi is available in the library and needs your student ID. [c5]  ← true, but not what you asked",
  },
  {
    q: "Can I keep a goldfish?",
    scores: [0.05, 0.09, 0.07, 0.04, 0.06, 0.18, 0.62, 0.26],
    gold: 6,
    right: "No. Pets aren't allowed, and that explicitly includes fish tanks. [c7]",
    wrong: "Small pets like fish are usually fine as long as they don't disturb your roommates.",
  },
];

export function RagPipeline() {
  const [qi, setQi] = useState("0");
  const [k, setK] = useState(2);
  const [useRag, setUseRag] = useState<"on" | "off">("on");
  const Q = QS[Number(qi)];
  const order = Q.scores.map((sc, i) => ({ i, sc })).sort((a, b) => b.sc - a.sc);
  const picked = order.slice(0, k).map((o) => o.i);
  const hit = useRag === "on" && picked.includes(Q.gold);
  const answer = hit ? Q.right : Q.wrong;
  const words = picked.reduce((n, i) => n + CHUNKS[i].split(" ").length, 0);

  return (
    <Frame
      kicker="sim"
      title="retrieve → augment → generate"
      caption="The second question is the interesting one. The library chunk says 'Wi-Fi' twice, so it outranks the chunk that actually answers the question. At k=1 the model gives a confident, cited, true-but-useless answer. Retrieval quality is the whole game."
    >
      <div className={s.controls}>
        <Seg
          label="question"
          value={qi}
          onChange={setQi}
          options={QS.map((q, i) => ({ v: String(i), l: `Q${i + 1}` }))}
        />
        <Seg
          label="retrieval"
          value={useRag}
          onChange={setUseRag}
          options={[
            { v: "on", l: "with RAG" },
            { v: "off", l: "model alone" },
          ]}
        />
        <Slider label="top-k chunks" value={k} min={1} max={4} onChange={setK} />
      </div>

      <p className={s.mono} style={{ margin: 0, fontSize: 13, color: "var(--bone)" }}>
        <span className={s.amber}>user ›</span> {Q.q}
      </p>

      <ol style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 4, opacity: useRag === "on" ? 1 : 0.35 }}>
        {order.map(({ i, sc }, rank) => {
          const on = useRag === "on" && rank < k;
          return (
            <li
              key={i}
              style={{
                display: "grid",
                gridTemplateColumns: "30px 44px minmax(0,1fr)",
                gap: 8,
                alignItems: "baseline",
                padding: "5px 8px",
                background: on ? "rgba(255, 176, 0,.08)" : "transparent",
                borderLeft: `2px solid ${on ? "var(--amber)" : "transparent"}`,
              }}
            >
              <span className={s.mono} style={{ fontSize: "max(var(--fig-min, 0px), 11px)", color: "var(--bone50)" }}>
                c{i + 1}
              </span>
              <span className={s.mono} style={{ fontSize: "max(var(--fig-min, 0px), 11px)", color: on ? "var(--amber)" : "var(--bone50)" }}>
                {sc.toFixed(2)}
              </span>
              <span style={{ fontSize: 13, lineHeight: 1.45, color: on ? "var(--bone)" : "var(--bone50)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {CHUNKS[i]}
                {i === Q.gold && <span className={s.amber}> ★</span>}
              </span>
            </li>
          );
        })}
      </ol>

      <div style={{ border: "1px solid var(--hair2)", background: "var(--night)", padding: "10px 12px" }}>
        <span className={`${s.mono} ${s.dim}`} style={{ fontSize: "max(var(--fig-min, 0px), 11px)" }}>
          ASSISTANT {useRag === "on" ? `(context: ${picked.map((i) => `c${i + 1}`).join(", ")})` : "(no context)"}
        </span>
        <p style={{ margin: "6px 0 0", fontSize: 14, lineHeight: 1.55, color: hit ? "var(--bone)" : "#ffa3b3" }}>{answer}</p>
      </div>

      <Stats
        items={[
          { l: "answer chunk ★ retrieved", v: hit ? "yes" : "no", tone: hit ? "good" : "bad" },
          { l: "context words", v: useRag === "on" ? words : 0 },
          { l: "grounded", v: hit ? "cited" : "guessing", tone: hit ? "good" : "bad" },
        ]}
      />
    </Frame>
  );
}

/* ───────────── Fine-tuning loss curves ───────────── */

type LR = "low" | "good" | "high";
type Data = "small" | "large";

function curves(lr: LR, data: Data) {
  const k = lr === "low" ? 0.16 : lr === "good" ? 0.65 : 1.4;
  const floor = 0.35;
  const pts: { t: number; tr: number; va: number }[] = [];
  for (let i = 0; i <= 60; i++) {
    const t = i / 5; // 0..12 epochs
    let tr = floor + 1.65 * Math.exp(-k * t);
    if (data === "small") tr -= 0.025 * t; // memorising drives train loss below the honest floor
    if (lr === "high") tr += 0.12 * Math.abs(Math.sin(t * 3.1)) + 0.03 * t;
    const gap = data === "small" ? 0.012 * Math.pow(t, 1.7) : 0.006 * t;
    const va = tr + 0.06 + gap + (lr === "high" ? 0.05 * t : 0) + (data === "small" ? 0.025 * t : 0);
    pts.push({ t, tr: Math.max(0.05, tr), va });
  }
  return pts;
}

export function LossCurves() {
  const [lr, setLr] = useState<LR>("good");
  const [data, setData] = useState<Data>("small");
  const [stop, setStop] = useState(8);
  const pts = useMemo(() => curves(lr, data), [lr, data]);
  const W = 600;
  const H = 220;
  const pad = 30;
  const x = (t: number) => pad + (t / 12) * (W - pad - 10);
  const y = (v: number) => 10 + (1 - Math.min(2.1, v) / 2.1) * (H - 40);
  const path = (key: "tr" | "va") => pts.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p[key]).toFixed(1)}`).join(" ");
  const best = pts.reduce((a, b) => (b.va < a.va ? b : a));
  const at = pts[Math.round(stop * 5)];
  const verdict =
    lr === "high"
      ? "unstable: lower the learning rate"
      : at.va - best.va < 0.03 && Math.abs(at.t - best.t) <= 2
        ? "sweet spot"
        : at.t < best.t
          ? "stopped early: still learning"
          : "memorising the training set";

  return (
    <Frame
      kicker="fig"
      title="train vs validation loss"
      caption="Training loss always looks great; it's graded on questions it has already seen. Validation loss is the honest one. When the two curves split apart, the model has stopped learning the task and started learning your dataset by heart, like revising one guide book and acing only its exact questions."
    >
      <div className={s.controls}>
        <Seg
          label="learning rate"
          value={lr}
          onChange={setLr}
          options={[
            { v: "low", l: "lr 1e-6" },
            { v: "good", l: "lr 2e-5" },
            { v: "high", l: "lr 5e-4" },
          ]}
        />
        <Seg
          label="dataset size"
          value={data}
          onChange={setData}
          options={[
            { v: "small", l: "300 examples" },
            { v: "large", l: "30k examples" },
          ]}
        />
        <Slider label="stop at epoch" value={stop} min={1} max={12} onChange={setStop} />
      </div>

      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="loss curves">
        {[0.5, 1, 1.5, 2].map((v) => (
          <g key={v}>
            <line x1={pad} x2={W - 10} y1={y(v)} y2={y(v)} stroke="var(--hair)" />
            <text x={pad - 6} y={y(v) + 3} fontSize={9} fill="var(--bone50)" textAnchor="end">
              {v}
            </text>
          </g>
        ))}
        {[0, 3, 6, 9, 12].map((t) => (
          <text key={t} x={x(t)} y={H - 8} fontSize={9} fill="var(--bone50)" textAnchor="middle">
            ep {t}
          </text>
        ))}
        <line x1={x(best.t)} x2={x(best.t)} y1={10} y2={H - 30} stroke="var(--amber)" strokeDasharray="2 4" strokeOpacity={0.6} />
        <text x={x(best.t) + 4} y={20} fontSize={9} fill="var(--amber)">
          best val
        </text>
        <path d={path("tr")} fill="none" stroke="var(--bone50)" strokeWidth={1.5} />
        <path d={path("va")} fill="none" stroke="var(--amber)" strokeWidth={2} />
        <line x1={x(stop)} x2={x(stop)} y1={10} y2={H - 30} stroke="var(--bone)" />
        <circle cx={x(stop)} cy={y(at.va)} r={4} fill="var(--amber)" />
        <text x={W - 12} y={y(pts[60].tr) + 12} fontSize={9} fill="var(--bone50)" textAnchor="end">
          train
        </text>
        <text x={W - 12} y={y(Math.min(2.1, pts[60].va)) - 6} fontSize={9} fill="var(--amber)" textAnchor="end">
          validation
        </text>
      </svg>

      <Stats
        items={[
          { l: "train loss", v: at.tr.toFixed(2) },
          { l: "val loss", v: at.va.toFixed(2) },
          { l: "verdict", v: verdict, tone: verdict === "sweet spot" ? "good" : "bad" },
        ]}
      />
    </Frame>
  );
}

/* ───────────── LoRA parameter calculator ───────────── */

function big(n: number) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(0)}k`;
  return String(n);
}

export function LoraCalc() {
  const [d, setD] = useState(4096);
  const [L, setL] = useState(32);
  const [r, setR] = useState("16");
  const rank = Number(r);
  const base = 12 * L * d * d; // rough transformer param count
  const full = base;
  const lora = L * 4 * 2 * d * rank; // q,k,v,o projections
  const pct = (lora / full) * 100;
  // GB of GPU memory, mixed precision + Adam: ~16 bytes per trainable param, 2 per frozen
  const memFull = (full * 16) / 1e9;
  const memLora = (base * 2 + lora * 16) / 1e9;

  const box = 120;
  const thin = Math.max(2, (rank / d) * box * 20);

  return (
    <Frame
      kicker="calc"
      title="full fine-tune vs LoRA"
      caption="LoRA freezes the big weight matrix W and learns two skinny matrices, A and B, whose product is the update. You train well under 1% of the parameters, so the optimiser state that normally eats your GPU mostly disappears. (Memory here is a rough rule of thumb: ~16 bytes per trainable parameter, 2 per frozen one, before activations.)"
    >
      <div className={s.controls}>
        <Slider label="hidden size d" value={d} min={1024} max={8192} step={512} onChange={setD} />
        <Slider label="layers" value={L} min={12} max={80} step={4} onChange={setL} />
        <Seg
          label="rank"
          value={r}
          onChange={setR}
          options={["4", "8", "16", "64"].map((v) => ({ v, l: `r=${v}` }))}
        />
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap" }} aria-hidden>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
          <span style={{ width: box, height: box, border: "1px solid var(--bone32)", background: "repeating-linear-gradient(45deg, transparent 0 6px, var(--hair) 6px 7px)" }} />
          <span className={`${s.mono} ${s.dim}`} style={{ fontSize: "max(var(--fig-min, 0px), 10px)" }}>W · d×d · frozen</span>
        </div>
        <span className={s.mono} style={{ color: "var(--bone50)" }}>+</span>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
          <span style={{ width: thin, height: box, background: "var(--amber)", transition: "width .3s" }} />
          <span className={`${s.mono} ${s.amber}`} style={{ fontSize: "max(var(--fig-min, 0px), 10px)" }}>B · d×r</span>
        </div>
        <span className={s.mono} style={{ color: "var(--bone50)" }}>×</span>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
          <span style={{ width: box, height: thin, background: "var(--amber)", transition: "height .3s" }} />
          <span className={`${s.mono} ${s.amber}`} style={{ fontSize: "max(var(--fig-min, 0px), 10px)" }}>A · r×d</span>
        </div>
      </div>

      <Stats
        items={[
          { l: "model params", v: big(base) },
          { l: "lora trainable", v: `${big(lora)} (${pct < 0.1 ? pct.toFixed(3) : pct.toFixed(2)}%)`, tone: "good" },
          { l: "gpu mem, full", v: `~${memFull.toFixed(0)} GB`, tone: "bad" },
          { l: "gpu mem, lora", v: `~${memLora.toFixed(0)} GB`, tone: "good" },
        ]}
      />
    </Frame>
  );
}
