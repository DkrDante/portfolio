"use client";

import { useRef, useState } from "react";
import { Btn, Frame, Seg, Slider, Stats, rng, s } from "./ui";

/* ───────────── Two timeouts that look the same ───────────── */

type Lane = "request" | "response";

export function TimeoutLanes() {
  const [lane, setLane] = useState<Lane>("request");
  const W = 600;
  const H = 170;
  const phoneX = 40;
  const serverX = W - 160;
  const midX = (phoneX + 120 + serverX) / 2;
  const charged = lane === "response";

  return (
    <Frame
      kicker="fig"
      title="two timeouts that look the same"
      live={charged ? "server: charged ₹40" : "server: nothing happened"}
      caption="Flip between the two lanes. On the right, the server's story changes completely. On the left, the phone shows the same spinner either way. That's why the client can't decide whether retrying is safe, and why the server has to."
    >
      <div className={s.controls}>
        <Seg
          label="where the message got lost"
          value={lane}
          onChange={(v: Lane) => setLane(v)}
          options={[
            { v: "request", l: "request lost on the way" },
            { v: "response", l: "response lost on the way back" },
          ]}
        />
      </div>
      <svg
        className={s.svg}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={
          charged
            ? "The request reaches the server, which charges ₹40, but the response is lost; the phone shows a spinner"
            : "The request is lost before reaching the server, nothing is charged; the phone shows a spinner"
        }
      >
        {/* phone */}
        <rect x={phoneX} y={20} width={120} height={130} fill="var(--night)" stroke="var(--hair2)" />
        <text x={phoneX + 60} y={44} fontSize={11} fill="var(--bone72)" textAnchor="middle">
          your phone
        </text>
        <circle cx={phoneX + 60} cy={88} r={16} fill="none" stroke="var(--hair2)" strokeWidth={4} />
        <path d={`M ${phoneX + 60} 72 A 16 16 0 0 1 ${phoneX + 76} 88`} fill="none" stroke="var(--amber)" strokeWidth={4} />
        <text x={phoneX + 60} y={132} fontSize={11} fill="var(--bone50)" textAnchor="middle">
          still loading…
        </text>

        {/* server */}
        <rect x={serverX} y={20} width={120} height={130} fill="var(--night)" stroke={charged ? "var(--amber)" : "var(--hair2)"} />
        <text x={serverX + 60} y={44} fontSize={11} fill="var(--bone72)" textAnchor="middle">
          the server
        </text>
        <text x={serverX + 60} y={92} fontSize={13} fill={charged ? "var(--amber)" : "var(--bone50)"} textAnchor="middle">
          {charged ? "charged ₹40" : "never heard"}
        </text>
        <text x={serverX + 60} y={110} fontSize={13} fill={charged ? "var(--amber)" : "var(--bone50)"} textAnchor="middle">
          {charged ? "" : "from you"}
        </text>

        {/* request arrow (top) */}
        <line
          x1={phoneX + 124}
          x2={lane === "request" ? midX - 10 : serverX - 6}
          y1={62}
          y2={62}
          stroke="var(--bone72)"
          strokeWidth={2}
        />
        {lane === "request" ? (
          <text x={midX + 4} y={66} fontSize={14} fill="#ff4f6d">
            ✕
          </text>
        ) : (
          <polygon points={`${serverX - 6},57 ${serverX + 2},62 ${serverX - 6},67`} fill="var(--bone72)" />
        )}
        <text x={(phoneX + 124 + serverX) / 2} y={52} fontSize={10} fill="var(--bone50)" textAnchor="middle">
          POST /payments
        </text>

        {/* response arrow (bottom) */}
        {lane === "response" && (
          <>
            <line x1={serverX - 4} x2={midX + 14} y1={116} y2={116} stroke="var(--bone72)" strokeWidth={2} />
            <text x={midX - 4} y={120} fontSize={14} fill="#ff4f6d">
              ✕
            </text>
            <text x={(phoneX + 124 + serverX) / 2} y={136} fontSize={10} fill="var(--bone50)" textAnchor="middle">
              201 created
            </text>
          </>
        )}
      </svg>
      <Stats
        items={[
          { l: "what the phone sees", v: "timeout" },
          { l: "money moved", v: charged ? "yes" : "no", tone: charged ? "bad" : "good" },
          { l: "safe to retry blindly?", v: charged ? "no" : "yes", tone: charged ? "bad" : "good" },
        ]}
      />
    </Frame>
  );
}

/* ───────────── Mash the pay button ───────────── */

const MAX_ATTEMPTS = 3;

export function DoubleTap() {
  const [loss, setLoss] = useState(40);
  const [keyed, setKeyed] = useState(true);
  const [taps, setTaps] = useState(0);
  const [seen, setSeen] = useState(0);
  const [charged, setCharged] = useState(0);
  const [replays, setReplays] = useState(0);
  const [log, setLog] = useState<string[]>(["new order: dosa, ₹40"]);
  const rand = useRef(rng(11));
  const done = useRef(false); // has the server already run this order's key?

  const tap = (times: number) => {
    let sSeen = 0;
    let sCharged = 0;
    let sReplays = 0;
    const lines: string[] = [];
    for (let t = 0; t < times; t++) {
      let attempt = 1;
      while (attempt <= MAX_ATTEMPTS) {
        const r = rand.current();
        const p = loss / 100;
        if (r < p / 2) {
          lines.push(`tap ${taps + t + 1}, try ${attempt}: request lost, timeout`);
          attempt++;
          continue;
        }
        sSeen++;
        let note: string;
        if (keyed && done.current) {
          sReplays++;
          note = "key seen before, replayed saved response";
        } else {
          sCharged++;
          done.current = true;
          note = "charged ₹40";
        }
        if (r < p) {
          lines.push(`tap ${taps + t + 1}, try ${attempt}: ${note}, response lost, timeout`);
          attempt++;
          continue;
        }
        lines.push(`tap ${taps + t + 1}, try ${attempt}: ${note}, phone shows paid`);
        break;
      }
      if (attempt > MAX_ATTEMPTS) lines.push(`tap ${taps + t + 1}: gave up after ${MAX_ATTEMPTS} tries`);
    }
    setTaps((v) => v + times);
    setSeen((v) => v + sSeen);
    setCharged((v) => v + sCharged);
    setReplays((v) => v + sReplays);
    setLog((l) => [...l, ...lines].slice(-6));
  };

  const reset = () => {
    setTaps(0);
    setSeen(0);
    setCharged(0);
    setReplays(0);
    done.current = false;
    rand.current = rng(11);
    setLog(["new order: dosa, ₹40"]);
  };

  return (
    <Frame
      kicker="sim"
      title="mash the pay button"
      live={keyed ? "idempotency key: on" : "idempotency key: off"}
      caption="Slide the network towards hostel Wi-Fi and mash the button. The app retries every timeout up to three times. Without a key, every request that reaches the server is a new charge. With one key for the order, the first request charges and every later one comes back as a replay. Watch 'requests the server saw' climb while 'times charged' stays at 1."
    >
      <div className={s.controls}>
        <Slider
          label="network"
          value={loss}
          min={0}
          max={80}
          step={10}
          onChange={setLoss}
          format={(v) => (v === 0 ? "fibre" : v >= 60 ? `hostel Wi-Fi (${v}% lost)` : `${v}% lost`)}
        />
      </div>
      <div className={s.controls}>
        <Btn amber onClick={() => tap(1)}>
          pay ₹40
        </Btn>
        <Btn onClick={() => tap(5)}>mash ×5</Btn>
        <Btn
          amber={keyed}
          onClick={() => {
            setKeyed((v) => !v);
            reset();
          }}
        >
          {keyed ? "✓" : "+"} idempotency key
        </Btn>
        <Btn onClick={reset}>new order</Btn>
      </div>
      <ul className={s.log}>
        {log.map((l, i) => (
          <li key={`${i}-${l}`} className={l.includes("charged") && charged > 1 && !keyed ? s.bad : ""}>
            {l}
          </li>
        ))}
      </ul>
      <Stats
        items={[
          { l: "taps", v: taps },
          { l: "requests the server saw", v: seen },
          { l: "replays", v: replays },
          { l: "times charged", v: charged, tone: charged > 1 ? "bad" : charged === 1 ? "good" : undefined },
        ]}
      />
    </Frame>
  );
}
