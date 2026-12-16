"use client";

import { useRef, useState } from "react";
import { Btn, Frame, Slider, Stats, s, useTicker } from "./ui";

type Phase = "pending" | "running" | "terminating";
type Pod = { id: string; node: number; phase: Phase };

const NODES = 3;
const HEX = "0123456789abcdef";

function podName(n: number) {
  let h = "";
  let x = ((n + 7) * 2654435761) >>> 0;
  for (let i = 0; i < 4; i++) {
    h += HEX[x & 15];
    x >>>= 4;
  }
  return `web-${h}`;
}

const INITIAL: Pod[] = [0, 1, 2, 3].map((i) => ({ id: podName(i), node: i % NODES, phase: "running" }));

export function ReconcileLoop() {
  const [desired, setDesired] = useState(4);
  const [pods, setPods] = useState<Pod[]>(INITIAL);
  const [down, setDown] = useState<boolean[]>([false, false, false]);
  const [log, setLog] = useState<string[]>(["deployment/web scaled to 4", "4/4 pods running"]);
  const seq = useRef(4);

  const say = (...lines: string[]) => setLog((l) => [...l, ...lines].slice(-6));

  const ref = useTicker(() => {
    const lines: string[] = [];
    let next = pods
      .filter((p) => p.phase !== "terminating")
      .map((p): Pod => {
        if (down[p.node]) {
          lines.push(`node-${p.node + 1} NotReady: evicting ${p.id}`);
          return { ...p, phase: "terminating" };
        }
        if (p.phase === "pending") {
          lines.push(`${p.id} Running`);
          return { ...p, phase: "running" };
        }
        return p;
      });

    const alive = next.filter((p) => p.phase !== "terminating");
    if (alive.length < desired) {
      const healthy = [0, 1, 2].filter((n) => !down[n]);
      if (healthy.length) {
        const missing = Math.min(2, desired - alive.length);
        for (let k = 0; k < missing; k++) {
          const load = (n: number) => next.filter((p) => p.node === n && p.phase !== "terminating").length;
          const node = healthy.reduce((a, b) => (load(b) < load(a) ? b : a));
          const id = podName(seq.current++);
          next = [...next, { id, node, phase: "pending" }];
          lines.push(`want ${desired}, have ${alive.length + k}: scheduling ${id} on node-${node + 1}`);
        }
      } else if (Math.random() < 0.3) {
        lines.push("0 nodes available: pods stuck Pending");
      }
    } else if (alive.length > desired) {
      const victim = alive[alive.length - 1];
      next = next.map((p) => (p.id === victim.id ? { ...p, phase: "terminating" } : p));
      lines.push(`want ${desired}, have ${alive.length}: terminating ${victim.id}`);
    }

    setPods(next);
    if (lines.length) say(...lines);
  }, 900);

  const kill = (id: string) => {
    setPods((ps) => ps.map((p) => (p.id === id ? { ...p, phase: "terminating" } : p)));
    say(`kubectl delete pod ${id}`);
  };

  const snap = () => {
    const alive = pods.filter((p) => p.phase !== "terminating");
    const gone = new Set(alive.filter((_, i) => i % 2 === 0).map((p) => p.id));
    setPods((ps) => ps.map((p) => (gone.has(p.id) ? { ...p, phase: "terminating" } : p)));
    say(`${gone.size} pods deleted. the controller does not care for drama.`);
  };

  const running = pods.filter((p) => p.phase === "running").length;
  const converged = running === desired && pods.every((p) => p.phase === "running");

  return (
    <div ref={ref}>
      <Frame
        kicker="sim"
        title="deployment/web"
        live="reconciling"
        caption="You only ever set the desired count. The control loop compares it with what's actually running and closes the gap, again and again. Click a pod to kill it, or take a node down."
      >
        <div className={s.controls}>
          <Slider label="spec.replicas" value={desired} min={0} max={9} onChange={setDesired} />
          <Btn onClick={snap}>snap (delete half)</Btn>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 8 }}>
          {[0, 1, 2].map((n) => (
            <div
              key={n}
              style={{
                border: `1px solid ${down[n] ? "#ff4f6d" : "var(--hair2)"}`,
                background: "var(--night)",
                padding: 10,
                minHeight: 150,
                display: "flex",
                flexDirection: "column",
                gap: 6,
                opacity: down[n] ? 0.6 : 1,
              }}
            >
              <button
                type="button"
                className={s.btn}
                style={{ padding: "5px 8px", fontSize: "max(var(--fig-min, 0px), 10px)", textAlign: "center" }}
                onClick={() => {
                  setDown((d) => d.map((v, i) => (i === n ? !v : v)));
                  say(down[n] ? `node-${n + 1} Ready` : `node-${n + 1} lost heartbeat`);
                }}
                aria-label={`${down[n] ? "Restore" : "Take down"} node ${n + 1}`}
              >
                node-{n + 1} {down[n] ? "✕ down" : "● up"}
              </button>
              {pods
                .filter((p) => p.node === n)
                .map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => p.phase !== "terminating" && kill(p.id)}
                    title="click to delete"
                    style={{
                      all: "unset",
                      cursor: "pointer",
                      padding: "4px 6px",
                      font: "400 11px/1.3 var(--t-mono)",
                      color: p.phase === "running" ? "var(--ink)" : "var(--bone72)",
                      background:
                        p.phase === "running"
                          ? "var(--amber)"
                          : p.phase === "pending"
                            ? "transparent"
                            : "rgba(255, 79, 109,.2)",
                      border: p.phase === "pending" ? "1px dashed var(--amber)" : "1px solid transparent",
                      textDecoration: p.phase === "terminating" ? "line-through" : "none",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {p.id}
                  </button>
                ))}
            </div>
          ))}
        </div>

        <ul className={s.log} aria-live="polite">
          {log.map((l, i) => (
            <li key={i + l}>
              <span className={s.dim}>$ </span>
              {l}
            </li>
          ))}
        </ul>

        <Stats
          items={[
            { l: "desired", v: desired },
            { l: "running", v: running },
            { l: "state", v: converged ? "converged" : "working…", tone: converged ? "good" : undefined },
          ]}
        />
      </Frame>
    </div>
  );
}
