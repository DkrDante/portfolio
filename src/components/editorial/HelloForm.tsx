"use client";

import { useState } from "react";
import styles from "./HelloForm.module.scss";

type Fields = { name: string; email: string; subject: string; message: string; company: string };
type Status = { kind: "idle" | "sending" | "ok" | "error"; text: string };

const EMPTY: Fields = { name: "", email: "", subject: "", message: "", company: "" };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX = 5000;

function validate(f: Fields): { field: keyof Fields; text: string } | null {
  if (!f.name.trim()) return { field: "name", text: "Your name is missing." };
  if (!EMAIL_RE.test(f.email.trim())) return { field: "email", text: "That email doesn't look right." };
  if (!f.subject.trim()) return { field: "subject", text: "Add a subject, a few words is fine." };
  if (f.message.trim().length < 10) return { field: "message", text: "The message needs at least 10 characters." };
  return null;
}

/** The contact form, posting to /api/contact (Resend). */
export function HelloForm({ fallbackEmail }: { fallbackEmail?: string }) {
  const [f, setF] = useState<Fields>(EMPTY);
  const [status, setStatus] = useState<Status>({ kind: "idle", text: "" });
  const [bad, setBad] = useState<keyof Fields | null>(null);

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setF((p) => ({ ...p, [k]: e.target.value }));
    if (bad === k) setBad(null);
  };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const problem = validate(f);
    if (problem) {
      setBad(problem.field);
      setStatus({ kind: "error", text: problem.text });
      document.getElementById(`hello-${problem.field}`)?.focus();
      return;
    }
    setStatus({ kind: "sending", text: "Sending…" });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(f),
      });
      const data = (await res.json().catch(() => null)) as { success?: boolean; message?: string } | null;
      if (res.ok && data?.success) {
        setStatus({ kind: "ok", text: data.message || "Sent. I'll reply soon." });
        setF(EMPTY);
      } else {
        setStatus({ kind: "error", text: data?.message || "Couldn't send right now." });
      }
    } catch {
      setStatus({ kind: "error", text: "Network error. Check your connection and try again." });
    }
  }

  const field = (k: "name" | "email" | "subject", n: string, label: string, type = "text", auto?: string) => (
    <label className={`${styles.field} ${bad === k ? styles.bad : ""}`}>
      <span className={styles.label}>
        <span>{n}</span> {label}
      </span>
      <input
        id={`hello-${k}`}
        type={type}
        value={f[k]}
        onChange={set(k)}
        autoComplete={auto}
        aria-invalid={bad === k || undefined}
        required
      />
    </label>
  );

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      <p className={`${styles.note} e-label`}>All fields are required.</p>
      <div className={styles.row}>
        {field("name", "01", "Name", "text", "name")}
        {field("email", "02", "Email", "email", "email")}
      </div>
      {field("subject", "03", "Subject")}
      <label className={`${styles.field} ${bad === "message" ? styles.bad : ""}`}>
        <span className={styles.label}>
          <span>04</span> Message
        </span>
        <textarea
          id="hello-message"
          rows={6}
          maxLength={MAX}
          value={f.message}
          onChange={set("message")}
          aria-invalid={bad === "message" || undefined}
          required
        />
        <span className={styles.count} aria-hidden>
          {f.message.length} / {MAX.toLocaleString("en")}
        </span>
      </label>

      {/* honeypot: hidden from people, tempting to bots */}
      <div className={styles.hp} aria-hidden>
        <label>
          Company
          <input name="company" tabIndex={-1} autoComplete="off" value={f.company} onChange={set("company")} />
        </label>
      </div>

      <div className={styles.foot}>
        <p className={`${styles.status} ${styles[status.kind]}`} role="status" aria-live="polite">
          {status.text}
          {status.kind === "error" && fallbackEmail && !bad && (
            <>
              {" "}
              Or write to <a href={fallbackEmail}>{fallbackEmail.replace("mailto:", "")}</a>.
            </>
          )}
        </p>
        <button type="submit" className={styles.send} disabled={status.kind === "sending"}>
          {status.kind === "sending" ? "Sending" : "Send message"} <span aria-hidden>→</span>
        </button>
      </div>
    </form>
  );
}
