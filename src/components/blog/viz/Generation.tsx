"use client";

import { useMemo, useState } from "react";
import { Btn, Frame, Seg, Slider, Stats, rng, s, useTicker } from "./ui";

/* ───────────── The generation loop, one token at a time ───────────── */

type Step = { cands: [string, number][]; pick: string };

const START = ["The", " cat", " sat", " on", " the"];
const STEPS: Step[] = [
  { cands: [[" mat", 0.41], [" floor", 0.18], [" sofa", 0.09], [" bed", 0.07], [" roof", 0.03]], pick: " mat" },
  { cands: [[".", 0.38], [",", 0.17], [" and", 0.16], [" all", 0.08], [" while", 0.06]], pick: "." },
  { cands: [[" It", 0.22], [" The", 0.19], [" Then", 0.08], [" She", 0.05], [" A", 0.04]], pick: " It" },
  { cands: [[" was", 0.35], [" purred", 0.12], [" looked", 0.1], [" seemed", 0.07], [" had", 0.06]], pick: " purred" },
  { cands: [[".", 0.31], [" softly", 0.2], [" loudly", 0.06], [" happily", 0.05], [" for", 0.04]], pick: " softly" },
  { cands: [[".", 0.71], [",", 0.09], [" and", 0.07], [" as", 0.03], [" in", 0.02]], pick: "." },
  { cands: [["<stop>", 0.64], [" The", 0.08], [" It", 0.07], [" Then", 0.04], ["\n", 0.04]], pick: "<stop>" },
];

export function NextTokenLoop() {
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(false);
  const done = i >= STEPS.length;
  const tokens = [...START, ...STEPS.slice(0, i).map((st) => st.pick).filter((t) => t !== "<stop>")];
  const cur = STEPS[Math.min(i, STEPS.length - 1)];
  const ref = useTicker(
    () => {
      setI((v) => {
        if (v >= STEPS.length) {
          setAuto(false);
          return v;
        }
        return v + 1;
      });
    },
    1400,
    auto,
  );
  const top = cur.cands[0][0];
  const lastPick = i > 0 ? STEPS[i - 1] : null;

  return (
    <Frame
      kicker="sim"
      title="the generation loop"
      live={auto ? "running" : false}
      caption="Every press is one trip around the loop: the model scores every possible next token, one gets picked, it's appended, and the whole sequence goes back in. Watch step 4: the sampler took ' purred' even though ' was' was more likely. That's sampling, not a bug. The loop ends when the model picks a stop token."
    >
      <div ref={ref} className={s.controls}>
        <Btn amber onClick={() => setI((v) => Math.min(v + 1, STEPS.length))}>
          next token
        </Btn>
        <Btn onClick={() => setAuto((a) => !a)}>{auto ? "pause" : "auto-play"}</Btn>
        <Btn
          onClick={() => {
            setI(0);
            setAuto(false);
          }}
        >
          reset
        </Btn>
      </div>
      <div className={s.chips} aria-live="polite">
        {tokens.map((t, k) => (
          <span key={k} className={`${s.chip} ${k === tokens.length - 1 && i > 0 ? s.chipNew : ""}`}>
            {t.replace(/^ /, "·")}
          </span>
        ))}
        {done && <span className={`${s.chip} ${s.chipStop}`}>&lt;stop&gt;</span>}
      </div>
      {!done ? (
        <div className={s.bars}>
          <span className={s.barsHead}>step {i + 1}: model's scores for the next token</span>
          {cur.cands.map(([t, p]) => (
            <div key={t} className={s.barRow}>
              <span className={s.mono}>{t.replace(/^ /, "·").replace("\n", "\\n")}</span>
              <div className={s.barTrack}>
                <div className={`${s.barFill} ${t === cur.pick ? s.barPick : ""}`} style={{ width: `${p * 100}%` }} />
              </div>
              <b>{(p * 100).toFixed(0)}%</b>
            </div>
          ))}
        </div>
      ) : (
        <p className={s.dim} style={{ margin: 0 }}>
          The model picked the stop token. That's the whole reply.
        </p>
      )}
      <Stats
        items={[
          { l: "tokens so far", v: tokens.length },
          { l: "generated", v: Math.max(0, tokens.length - START.length) },
          {
            l: "last pick",
            v: lastPick ? (lastPick.pick === lastPick.cands[0][0] ? "top choice" : "sampled") : "–",
            tone: lastPick && lastPick.pick !== lastPick.cands[0][0] ? "bad" : undefined,
          },
          { l: "most likely next", v: done ? "–" : top.replace(/^ /, "·") },
        ]}
      />
    </Frame>
  );
}

/* ───────────── A toy tokenizer ───────────── */

const WHOLE = new Set(
  "the a an of to in on and or is it was cat sat mat dog how many what when where why who this that with for are you i we they he she at by be not can will do does has have had from as hello world model token tokens text word words strawberry".split(
    " ",
  ),
);
const PIECES = [
  "ization", "ation", "tion", "ment", "ness", "able", "ible", "ing", "ers", "est", "ful", "less", "ous", "ive",
  "ify", "ed", "er", "ly", "un", "re", "pre", "dis", "believ", "straw", "berry", "token", "graph", "photo", "happi",
];

function toyTokenize(text: string): string[] {
  const out: string[] = [];
  const parts = text.match(/ ?[A-Za-z]+| ?[0-9]+| ?[^A-Za-z0-9 ]| +/g) || [];
  for (const part of parts) {
    const lead = part.startsWith(" ") ? " " : "";
    const w = part.trim();
    if (!w) {
      out.push(part);
      continue;
    }
    if (/^[0-9]+$/.test(w)) {
      // numbers get chopped into chunks of up to 3 digits
      const chunks = w.match(/.{1,3}/g) || [];
      chunks.forEach((c, k) => out.push((k === 0 ? lead : "") + c));
      continue;
    }
    if (WHOLE.has(w.toLowerCase())) {
      out.push(lead + w);
      continue;
    }
    // greedy: known pieces where they fit, otherwise chunks of up to 4 letters
    let rest = w;
    let first = true;
    while (rest) {
      const low = rest.toLowerCase();
      const piece = PIECES.filter((p) => low.startsWith(p)).sort((a, b) => b.length - a.length)[0];
      const take = piece ? piece.length : Math.min(4, rest.length);
      out.push((first ? lead : "") + rest.slice(0, take));
      rest = rest.slice(take);
      first = false;
    }
  }
  return out;
}

const PRESETS = [
  { v: "unbelievable", l: "unbelievable" },
  { v: "The cat sat on the mat", l: "cat sentence" },
  { v: "How many r's in strawberry?", l: "strawberry" },
  { v: "2026-12-04", l: "a date" },
  { v: "Tokenization is unbelievably weird", l: "rare words" },
];

export function TokenSplitter() {
  const [text, setText] = useState(PRESETS[0].v);
  const toks = useMemo(() => toyTokenize(text), [text]);
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  return (
    <Frame
      kicker="toy"
      title="what the model actually reads"
      caption="A toy tokenizer, so the splits are illustrative, not any real model's. The pattern is real though: common words are one token, rare words get chopped into pieces, numbers split into uneven chunks, and the space (shown as ·) sticks to the next word. Try counting the r's in strawberry when you only see two chunks."
    >
      <div className={s.controls}>
        {PRESETS.map((p) => (
          <button key={p.v} type="button" className={`${s.btn} ${text === p.v ? s.btnAmber : ""}`} onClick={() => setText(p.v)}>
            {p.l}
          </button>
        ))}
      </div>
      <input
        className={s.textIn}
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, 120))}
        aria-label="text to tokenize"
        spellCheck={false}
      />
      <div className={s.chips}>
        {toks.map((t, k) => (
          <span key={k} className={`${s.chip} ${k % 2 ? s.chipAlt : ""}`}>
            {t.replace(/ /g, "·")}
          </span>
        ))}
      </div>
      <Stats
        items={[
          { l: "characters", v: text.length },
          { l: "words", v: words },
          { l: "tokens", v: toks.length, tone: "good" },
          { l: "tokens / word", v: words ? (toks.length / words).toFixed(2) : "–" },
        ]}
      />
    </Frame>
  );
}

/* ───────────── Temperature and top-p ───────────── */

const BASE: [string, number][] = [
  [" mat", 0.41],
  [" floor", 0.18],
  [" sofa", 0.09],
  [" bed", 0.07],
  [" chair", 0.06],
  [" rug", 0.05],
  [" roof", 0.03],
  [" keyboard", 0.02],
  [" moon", 0.01],
];

export function TemperaturePlayground() {
  const [T, setT] = useState(1);
  const [topP, setTopP] = useState(1);
  const [mode, setMode] = useState<"sample" | "greedy">("sample");
  const [tally, setTally] = useState<Record<string, number>>({});
  const [seed, setSeed] = useState(1);

  const probs = useMemo(() => {
    if (mode === "greedy") return BASE.map(([t], i) => [t, i === 0 ? 1 : 0, true] as [string, number, boolean]);
    const w = BASE.map(([, p]) => Math.pow(p, 1 / T));
    const z = w.reduce((a, b) => a + b, 0);
    const scaled = w.map((x) => x / z);
    // top-p: keep the smallest set of most-likely tokens whose total reaches topP
    let acc = 0;
    const keep = scaled.map((p) => {
      const k = acc < topP - 1e-9;
      acc += p;
      return k;
    });
    const kz = scaled.reduce((a, p, i) => a + (keep[i] ? p : 0), 0);
    return BASE.map(([t], i) => [t, keep[i] ? scaled[i] / kz : 0, keep[i]] as [string, number, boolean]);
  }, [T, topP, mode]);

  const sample = (n: number) => {
    const r = rng(seed * 7919);
    const next = { ...tally };
    for (let k = 0; k < n; k++) {
      let u = r();
      let pick = probs[0][0];
      for (const [t, p] of probs) {
        if (u < p) {
          pick = t;
          break;
        }
        u -= p;
      }
      next[pick] = (next[pick] || 0) + 1;
    }
    setTally(next);
    setSeed((v) => v + 1);
  };
  const total = Object.values(tally).reduce((a, b) => a + b, 0);
  const kept = probs.filter(([, , k]) => k).length;
  const entropy = -probs.reduce((a, [, p]) => a + (p > 0 ? p * Math.log2(p) : 0), 0);

  return (
    <Frame
      kicker="play"
      title="temperature and top-p"
      caption="Bars are the probabilities the sampler actually uses for the next word after 'The cat sat on the'. Low temperature sharpens them until the favourite always wins. High temperature flattens them so ' moon' gets a real chance. Top-p then drops the long tail. Draw some samples and compare the tally with the bars."
    >
      <Seg
        label="decoding"
        value={mode}
        onChange={(v) => {
          setMode(v);
          setTally({});
        }}
        options={[
          { v: "sample", l: "sampling" },
          { v: "greedy", l: "greedy" },
        ]}
      />
      {mode === "sample" && (
        <div className={s.controls}>
          <Slider
            label="temperature"
            value={T}
            min={0.1}
            max={2}
            step={0.05}
            onChange={(v) => {
              setT(v);
              setTally({});
            }}
            format={(v) => v.toFixed(2)}
          />
          <Slider
            label="top-p"
            value={topP}
            min={0.3}
            max={1}
            step={0.05}
            onChange={(v) => {
              setTopP(v);
              setTally({});
            }}
            format={(v) => v.toFixed(2)}
          />
        </div>
      )}
      <div className={s.bars}>
        {probs.map(([t, p, keep]) => (
          <div key={t} className={`${s.barRow} ${keep ? "" : s.barCut}`}>
            <span className={s.mono}>{t.replace(/^ /, "·")}</span>
            <div className={s.barTrack}>
              <div className={s.barFill} style={{ width: `${p * 100}%` }} />
              {total > 0 && (
                <div className={s.barTally} style={{ width: `${((tally[t] || 0) / total) * 100}%` }} title="share of samples" />
              )}
            </div>
            <b>{keep ? `${(p * 100).toFixed(p < 0.1 ? 1 : 0)}%` : "cut"}</b>
          </div>
        ))}
      </div>
      <div className={s.controls}>
        <Btn amber onClick={() => sample(1)}>
          sample 1
        </Btn>
        <Btn onClick={() => sample(50)}>sample 50</Btn>
        <Btn onClick={() => setTally({})}>clear</Btn>
        {total > 0 && <span className={s.dim}>orange line = share of your {total} samples</span>}
      </div>
      <Stats
        items={[
          { l: "tokens in play", v: kept },
          { l: "top token", v: `${(probs[0][1] * 100).toFixed(0)}%` },
          { l: "entropy (bits)", v: entropy.toFixed(2) },
        ]}
      />
    </Frame>
  );
}
