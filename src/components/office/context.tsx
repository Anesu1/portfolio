"use client";
import { createContext, useContext } from "react";
import type { Book, Collection, Rec } from "../../office/types";

export type Item = { collection: Collection; id: string; version?: number; data?: unknown; void?: boolean };
export type Ctx = {
  book: Book;
  today: string;
  save: (items: Item[], reason?: string) => Promise<void>;
  /** Opens the form for a new record, or for one that exists. */
  edit: (collection: Collection, rec?: Rec<any> | null, preset?: object) => void;
  updateValues: () => void;
};
export const Office = createContext<Ctx>(null as unknown as Ctx);
export const useOffice = () => useContext(Office);
export const newId = () => crypto.randomUUID();

export async function call<T = any>(path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/office/api/${path}`, body === undefined ? { cache: "no-store" } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new Error("You seem to be offline. Nothing was saved.");
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== "login" && path !== "setup") window.dispatchEvent(new Event("office-signed-out"));
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Nothing was changed.");
  return data;
}

const nf = (d: number) => new Intl.NumberFormat("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const two = nf(2), zero = nf(0);
export const NONE = "Not known";
export const usd = (n: number | null | undefined, round = false) => (n === null || n === undefined ? NONE : `${n < -0.004 ? "−\u2060" : ""}$${(round ? zero : two).format(Math.abs(n))}`);
export const money = (n: number | null | undefined, currency: string) => (n === null || n === undefined ? NONE : currency === "USD" ? usd(n) : `${currency} ${two.format(n)}`);
export const signed = (n: number | null) => (n === null ? NONE : n > 0.004 ? `+${usd(n)}` : usd(n));
export const pct = (n: number | null | undefined, d = 1) => (n === null || n === undefined ? NONE : `${n.toFixed(d).replace("-", "−")}%`);
export const day = (d: string | null | undefined) => (d ? new Date(d.slice(0, 10) + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "No date");
export const monthName = (m: string, short = false) => new Date(m.slice(0, 7) + "-15T12:00:00Z").toLocaleDateString("en-GB", { month: short ? "short" : "long", year: short ? "2-digit" : "numeric", timeZone: "UTC" });
export const units = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 }).format(n);
