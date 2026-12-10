"use client";

import { useState } from "react";
import styles from "./ContactTerminal.module.scss";

type Fields = { name: string; email: string; subject: string; message: string; company: string };
type Status = { kind: "idle" | "sending" | "ok" | "error"; text: string };

const EMPTY: Fields = { name: "", email: "", subject: "", message: "", company: "" };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(f: Fields): string | null {
  if (!f.name.trim()) return "name is required";
  if (!EMAIL_RE.test(f.email.trim())) return "email doesn't look valid";
  if (!f.subject.trim()) return "subject is required";
  if (f.message.trim().length < 10) return "message must be at least 10 characters";
  return null;
}

export function ContactTerminal({ fallbackEmail }: { fallbackEmail?: string }) {
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [status, setStatus] = useState<Status>({ kind: "idle", text: "" });

  const set =
    (key: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setFields((prev) => ({ ...prev, [key]: e.target.value }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const problem = validate(fields);
    if (problem) {
      setStatus({ kind: "error", text: problem });
      return;
    }
    setStatus({ kind: "sending", text: "sending..." });
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(fields),
      });
      const data = (await res.json().catch(() => null)) as { success?: boolean; message?: string } | null;
      if (res.ok && data?.success) {
        setStatus({ kind: "ok", text: data.message || "Message sent." });
        setFields(EMPTY);
      } else {
        setStatus({ kind: "error", text: data?.message || "Couldn't send right now." });
      }
    } catch {
      setStatus({ kind: "error", text: "Network error. Check your connection and try again." });
    }
  }

  const sending = status.kind === "sending";

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      <div className={styles.row}>
        <label className={styles.field}>
          <span className={styles.flag}>--name</span>
          <input
            className={styles.input}
            name="name"
            autoComplete="name"
            maxLength={100}
            value={fields.name}
            onChange={set("name")}
            disabled={sending}
            required
          />
        </label>
        <label className={styles.field}>
          <span className={styles.flag}>--email</span>
          <input
            className={styles.input}
            name="email"
            type="email"
            autoComplete="email"
            maxLength={200}
            value={fields.email}
            onChange={set("email")}
            disabled={sending}
            required
          />
        </label>
      </div>

      <label className={styles.field}>
        <span className={styles.flag}>--subject</span>
        <input
          className={styles.input}
          name="subject"
          maxLength={150}
          value={fields.subject}
          onChange={set("subject")}
          disabled={sending}
          required
        />
      </label>

      <label className={styles.field}>
        <span className={styles.flag}>--message</span>
        <textarea
          className={`${styles.input} ${styles.textarea}`}
          name="message"
          rows={5}
          maxLength={5000}
          value={fields.message}
          onChange={set("message")}
          disabled={sending}
          required
        />
      </label>

      {/* honeypot: hidden from people, tempting to bots */}
      <div className={styles.hp} aria-hidden>
        <label>
          Company
          <input name="company" tabIndex={-1} autoComplete="off" value={fields.company} onChange={set("company")} />
        </label>
      </div>

      <div className={styles.actions}>
        <button type="submit" className="t-btn t-btn--amber" disabled={sending}>
          {sending ? "Sending..." : "Send message"} <span className="t-arr">→</span>
        </button>
        {fallbackEmail && (
          <a href={fallbackEmail} className="t-btn t-btn--ghost">
            Or email me <span className="t-arr">→</span>
          </a>
        )}
      </div>

      <p
        className={`${styles.status} ${status.kind === "ok" ? styles.ok : ""} ${status.kind === "error" ? styles.err : ""}`}
        role="status"
        aria-live="polite"
      >
        {status.text && (
          <>
            <span className={styles.caret}>&gt;</span> {status.kind === "error" ? "error: " : ""}
            {status.text}
          </>
        )}
      </p>
    </form>
  );
}
