"use client";
import { useState, type FormEvent } from "react";
import { profile } from "../content/profile";

type Status = "idle" | "sending" | "sent" | "error";

export default function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  return (
    <form className="contact-form" method="post" action="/api/contact" onSubmit={submit}>
      <label>
        Your name
        <input name="name" autoComplete="name" maxLength={200} required />
      </label>
      <label>
        Your email
        <input name="email" type="email" autoComplete="email" maxLength={320} required />
      </label>
      <label className="wide">
        What do you need?
        <textarea name="message" rows={5} maxLength={5000} required />
      </label>
      <label className="trap" aria-hidden="true">
        Leave this empty
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <button className="button" type="submit" disabled={status === "sending"}>
        {status === "sending" ? "Sending…" : "Send message"}
      </button>
      <p className="form-status" role="status">
        {status === "sent" && "Sent. I’ll reply to the address you gave."}
        {status === "error" && (
          <>
            That didn’t send. Your message is still here, or you can email <a href={`mailto:${profile.email}`}>{profile.email}</a>.
          </>
        )}
      </p>
    </form>
  );
}
