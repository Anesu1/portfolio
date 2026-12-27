import { NextResponse } from "next/server";
import { Resend } from "resend";
import { z } from "zod";
import { ownerNotificationEmail, senderConfirmationEmail } from "./email-templates";

const contactSchema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(320),
  message: z.string().trim().min(1).max(5000),
  // Hidden field. People never see it; form-filling bots do.
  website: z.string().max(500).optional(),
});

// Best effort, per server instance. Enough to stop one address flooding the inbox.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const recent = new Map<string, number[]>();

function limited(ip: string) {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  hits.push(now);
  recent.set(ip, hits);
  if (recent.size > 5000) recent.clear();
  return hits.length > MAX_PER_WINDOW;
}

// Without JavaScript the browser posts the form itself, so answer with a small page instead of JSON.
export async function POST(request: Request) {
  if (request.headers.get("content-type")?.includes("application/json")) return handle(request, await request.json().catch(() => null));
  const form = await request.formData().catch(() => null);
  const result = await handle(request, form && Object.fromEntries(form));
  const text = result.ok ? "Sent. I’ll reply to the address you gave." : "That didn’t send. Go back to find your message, or email ndoroanesuk@gmail.com.";
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Contact | Anesu Ndoro</title><body style="font:1.2rem/1.5 system-ui;max-width:32rem;margin:20vh auto;padding:0 20px"><p>${text}</p><p><a href="/">Back to the site</a></p>`,
    { status: result.status, headers: { "content-type": "text/html; charset=utf-8" } },
  );
}

async function handle(request: Request, body: unknown) {
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
  }

  if (parsed.data.website) return NextResponse.json({ ok: true });

  const ip = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (limited(ip)) {
    console.warn("Contact form rate limit reached");
    return NextResponse.json({ error: "Too many messages. Try again in a few minutes." }, { status: 429 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("RESEND_API_KEY is not set");
    return NextResponse.json({ error: "Contact form is not configured yet." }, { status: 500 });
  }

  const { name, email, message } = parsed.data;
  const resend = new Resend(apiKey);
  const fromEmail = process.env.CONTACT_FROM_EMAIL ?? "Portfolio Contact <hello@anesundoro.me>";
  const ownerEmail = process.env.CONTACT_TO_EMAIL ?? "ndoroanesuk@gmail.com";

  const notification = ownerNotificationEmail({ name, email, message });
  const { error } = await resend.emails.send({
    from: fromEmail,
    to: ownerEmail,
    replyTo: email,
    subject: notification.subject,
    html: notification.html,
    text: notification.text,
  });

  if (error) {
    console.error("Resend error", error);
    return NextResponse.json({ error: "Message failed to send." }, { status: 502 });
  }

  // Best-effort confirmation back to the sender — the owner has already
  // received the real message above, so a failure here shouldn't fail the
  // request, just get logged.
  const confirmation = senderConfirmationEmail({ name });
  const { error: confirmationError } = await resend.emails.send({
    from: fromEmail,
    to: email,
    replyTo: ownerEmail,
    subject: confirmation.subject,
    html: confirmation.html,
    text: confirmation.text,
  });

  if (confirmationError) {
    console.error("Resend confirmation email error", confirmationError);
  }

  return NextResponse.json({ ok: true });
}
