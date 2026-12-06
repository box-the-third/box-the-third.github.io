"use client";

import { useEffect, useSyncExternalStore } from "react";
import { BDT_PER_USD } from "@/content/services";

// ═══════════════════════════════════════════════════════════════
//  Currency for the Services prices.
//  Prices are set in USD. Other currencies use today's exchange rate
//  (open.er-api.com, free, no key), cached for 12 hours; if the rate
//  service is down, the fallback table below is used.
//  BDT is special: taka prices are stored exactly, so they are shown as-is.
// ═══════════════════════════════════════════════════════════════

export const CURRENCIES = [
  { code: "USD", name: "US dollar" },
  { code: "BDT", name: "Bangladeshi taka" },
  { code: "SAR", name: "Saudi riyal" },
  { code: "AED", name: "UAE dirham" },
  { code: "GBP", name: "British pound" },
  { code: "EUR", name: "Euro" },
  { code: "CAD", name: "Canadian dollar" },
  { code: "AUD", name: "Australian dollar" },
] as const;

export type Fx = (typeof CURRENCIES)[number]["code"];

// Units per 1 USD, used only until live rates arrive (or if they can't).
const FALLBACK: Record<Fx, number> = {
  USD: 1,
  BDT: BDT_PER_USD,
  SAR: 3.75,
  AED: 3.6725,
  GBP: 0.77,
  EUR: 0.92,
  CAD: 1.42,
  AUD: 1.52,
};

const RATES_KEY = "fx:rates";
const CODE_KEY = "fx:code";
const TTL = 12 * 60 * 60 * 1000;

type State = { code: Fx; rates: Record<Fx, number>; live: boolean };
let state: State = { code: "USD", rates: FALLBACK, live: false };
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const set = (next: Partial<State>) => {
  state = { ...state, ...next };
  emit();
};

let started = false;
function start() {
  if (started || typeof window === "undefined") return;
  started = true;

  try {
    const saved = localStorage.getItem(CODE_KEY) as Fx | null;
    if (saved && saved in FALLBACK) set({ code: saved });
  } catch {
    /* private mode */
  }

  try {
    const cached = JSON.parse(localStorage.getItem(RATES_KEY) || "null");
    if (cached && Date.now() - cached.at < TTL) {
      set({ rates: { ...FALLBACK, ...pick(cached.rates) }, live: true });
      return;
    }
  } catch {
    /* ignore a broken cache */
  }

  fetch("https://open.er-api.com/v6/latest/USD")
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((d) => {
      if (d?.result !== "success" || !d.rates) return;
      const rates = pick(d.rates);
      set({ rates: { ...FALLBACK, ...rates }, live: true });
      try {
        localStorage.setItem(RATES_KEY, JSON.stringify({ at: Date.now(), rates }));
      } catch {
        /* ignore */
      }
    })
    .catch(() => {
      /* keep the fallback rates */
    });
}

function pick(all: Record<string, number>): Partial<Record<Fx, number>> {
  const out: Partial<Record<Fx, number>> = {};
  for (const { code } of CURRENCIES) {
    const v = Number(all?.[code]);
    if (v > 0) out[code] = v;
  }
  return out;
}

export function setCurrency(code: Fx) {
  set({ code });
  try {
    localStorage.setItem(CODE_KEY, code);
  } catch {
    /* ignore */
  }
}

const SERVER: State = { code: "USD", rates: FALLBACK, live: false };

/** Current currency + rates. Renders USD on the server and first paint, then the saved choice. */
export function useFx() {
  const s = useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => state,
    () => SERVER
  );
  useEffect(start, []);
  return s;
}

/**
 * A tier's price (stored in BDT) in the chosen currency, for the Services list.
 * Every currency shows a whole number rounded to the nearest 10 (never below 10),
 * so $29.40 reads $30 and SAR 112.5 reads SAR 110. A zero price reads "Free".
 */
export function money(bdt: number, code: Fx, rates: Record<Fx, number>): string {
  if (bdt <= 0) return "Free";
  const raw = code === "BDT" ? bdt : (bdt / BDT_PER_USD) * rates[code];
  const value = Math.max(10, Math.round(raw / 10) * 10);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: code,
    currencyDisplay: code === "BDT" ? "narrowSymbol" : "symbol",
    maximumFractionDigits: 0,
  }).format(value);
}
