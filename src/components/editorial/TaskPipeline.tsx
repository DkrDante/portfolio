"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import styles from "./TaskPipeline.module.scss";

type Stage = { key: string; label: string; title: string; text: string; href: string; read: string; meta: string };

// Each stage summarises a post already on the site, and links to it.
const STAGES: Stage[] = [
  {
    key: "spec",
    label: "Spec",
    title: "Write the task",
    text: "Difficulty has to come from the problem, not from a vague prompt. A clear spec, a reference solution, and a real reason a strong model might still fail.",
    href: "/blog/writing-tasks-frontier-models-fail",
    read: "Writing tasks frontier models fail",
    meta: "instruction · reference solution",
  },
  {
    key: "env",
    label: "Environment",
    title: "Pin the kitchen",
    text: "A container where only the model changes between runs: pinned versions and inputs, and enough reference runs to prove it doesn't flake.",
    href: "/blog/works-on-my-container",
    read: "Works on my container",
    meta: "pinned image · reference runs",
  },
  {
    key: "grader",
    label: "Grader",
    title: "Check the result and the path",
    text: "Tests or a rubric that pass the honest solution, catch faked success and forbidden shortcuts, and leave the model an honest way out.",
    href: "/blog/gaming-the-spec-vs-cheating-the-grader",
    read: "Gaming the spec vs. cheating the grader",
    meta: "verifier · rubric · exit",
  },
  {
    key: "runs",
    label: "Runs",
    title: "Sample the target model",
    text: "Many attempts by the policy that will be trained. The solve rate only means something for that model, not for a stronger one.",
    href: "/blog/calibrating-task-difficulty-for-rl",
    read: "Calibrating task difficulty for RL",
    meta: "n attempts · same policy",
  },
  {
    key: "calib",
    label: "Calibrate",
    title: "Measure the solve rate",
    text: "An interval, not a point estimate, with more attempts where a task sits near the edge of the band. Tasks in band ship, after reading a few of their failures.",
    href: "/blog/calibrating-task-difficulty-for-rl",
    read: "Calibrating task difficulty for RL",
    meta: "Wilson interval · adaptive sampling",
  },
];

const CYCLE_MS = 4200;

/** The task pipeline as a live wiring diagram: click a stage to read it. */
export function TaskPipeline() {
  const [on, setOn] = useState(0);
  const [auto, setAuto] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  // only cycle while on screen, and stop for good once someone picks a stage
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!auto || !visible) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setOn((v) => (v + 1) % STAGES.length), CYCLE_MS);
    return () => window.clearInterval(t);
  }, [auto, visible]);

  const pick = (i: number) => {
    setAuto(false);
    setOn(i);
  };
  const s = STAGES[on];

  return (
    <div ref={root} className={styles.wrap}>
      <ol className={styles.flow} aria-label="How a training task gets made">
        {STAGES.map((st, i) => (
          <li key={st.key} className={styles.step} data-on={i === on || undefined} data-done={i < on || undefined}>
            <button
              type="button"
              className={styles.node}
              onClick={() => pick(i)}
              aria-pressed={i === on}
              aria-controls="pipeline-detail"
              data-cursor="Inspect"
            >
              <span className={styles.sq} aria-hidden />
              <span className={styles.n}>{String(i + 1).padStart(2, "0")}</span>
              <span className={styles.name}>{st.label}</span>
              <span className={styles.meta}>{st.meta}</span>
            </button>
            {i < STAGES.length - 1 && (
              <span className={styles.wire} aria-hidden>
                <span className={styles.packet} style={{ animationDelay: `${i * 0.35}s` }} />
              </span>
            )}
          </li>
        ))}
      </ol>

      <div className={styles.loop} aria-hidden>
        <span className={styles.loopLine}>
          <span className={styles.loopPacket} />
        </span>
        <span className={styles.loopLabel}>too easy or too hard → rework the spec · a 0% task is often broken, not hard</span>
      </div>

      <div id="pipeline-detail" className={styles.detail} aria-live="polite">
        <span className={styles.detailN}>
          {String(on + 1).padStart(2, "0")} / {String(STAGES.length).padStart(2, "0")}
        </span>
        <div key={s.key} className={styles.detailBody}>
          <h3 className={styles.detailTitle}>{s.title}</h3>
          <p className={styles.detailText}>{s.text}</p>
          <Link href={s.href} className="e-link" data-cursor="Read">
            {s.read} <span className="e-arr">→</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
