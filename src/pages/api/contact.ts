import type { NextApiRequest, NextApiResponse } from "next";
import { Resend } from "resend";

type ResponseData = { success: boolean; message: string };

const LIMITS = { name: 100, email: 200, subject: 150, message: 5000 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Best-effort per-instance rate limit: 5 messages per IP per 10 minutes.
// Serverless instances don't share memory, so this slows down casual abuse
// rather than guaranteeing a global limit.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_PER_WINDOW;
}

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

// Auto-reply to the sender. Only runs when CONTACT_FROM is an address on a domain
// verified in Resend (the onboarding sender can't deliver to other people), and
// can be turned off with CONTACT_AUTOREPLY=off.
// The text is fixed on purpose: nothing the visitor typed is copied into it, so
// the form can't be used to send someone else an email with arbitrary content.
const AUTOREPLY_TEXT = `Hi,

Thanks for getting in touch. Your message reached me, and I'll reply personally within a few days.

If it's urgent, you can also find me on LinkedIn: https://www.linkedin.com/in/dkrdante

Yashvardhan

--
This is an automatic reply to a message sent through my portfolio's contact form.
If you didn't send one, someone may have entered your address by mistake. You can ignore this email.`;

async function sendAutoReply(resend: Resend, to: string) {
  const from = process.env.CONTACT_FROM;
  if (!from || process.env.CONTACT_AUTOREPLY === "off") return;
  try {
    const { error } = await resend.emails.send({
      from,
      to,
      replyTo: process.env.CONTACT_EMAIL,
      subject: "Thanks for reaching out",
      text: AUTOREPLY_TEXT,
      headers: { "Auto-Submitted": "auto-replied" },
    });
    if (error) console.error("Contact form: auto-reply failed", error);
  } catch (err) {
    // The main message already went through; a failed auto-reply shouldn't fail the request.
    console.error("Contact form: auto-reply threw", err);
  }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse<ResponseData>) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ success: false, message: "Method not allowed" });
  }

  const body = (req.body ?? {}) as Record<string, unknown>;

  // Honeypot: real users never see or fill this field. Pretend success so bots move on.
  if (typeof body.company === "string" && body.company.trim() !== "") {
    return res.status(200).json({ success: true, message: "Message sent." });
  }

  const name = clean(body.name, LIMITS.name);
  const email = clean(body.email, LIMITS.email);
  const subject = clean(body.subject, LIMITS.subject);
  const message = clean(body.message, LIMITS.message);

  if (!name || !email || !subject || !message) {
    return res.status(400).json({ success: false, message: "All fields are required." });
  }
  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ success: false, message: "That email address doesn't look valid." });
  }
  if (message.length < 10) {
    return res.status(400).json({ success: false, message: "Message must be at least 10 characters." });
  }

  const forwarded = req.headers["x-forwarded-for"];
  const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0].trim() || req.socket.remoteAddress || "unknown";
  if (rateLimited(ip)) {
    return res.status(429).json({ success: false, message: "Too many messages. Try again in a few minutes." });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_EMAIL;
  if (!apiKey || !to) {
    console.error("Contact form: RESEND_API_KEY or CONTACT_EMAIL is not set");
    return res.status(500).json({ success: false, message: "Contact form isn't configured. Please email me directly." });
  }

  // onboarding@resend.dev works without a verified domain, but can only deliver
  // to the Resend account's own address. Set CONTACT_FROM once a domain is verified.
  const from = process.env.CONTACT_FROM || "Portfolio Contact <onboarding@resend.dev>";

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to,
      replyTo: email,
      subject: `[Portfolio] ${subject}`,
      text: `From: ${name} <${email}>\nSubject: ${subject}\n\n${message}\n\n-- \nSent from the portfolio contact form`,
    });

    if (error) {
      console.error("Contact form: Resend error", error);
      return res.status(502).json({ success: false, message: "Couldn't send right now. Please email me directly." });
    }

    await sendAutoReply(resend, email);

    return res.status(200).json({ success: true, message: "Message sent. I'll get back to you soon." });
  } catch (err) {
    console.error("Contact form: unexpected error", err);
    return res.status(500).json({ success: false, message: "Couldn't send right now. Please email me directly." });
  }
}
