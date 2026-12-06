"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CURRENCIES, setCurrency, useFx } from "@/lib/fx";
import { cn } from "@/lib/utils";

/** "USD ▾" button that opens a short currency list. The choice applies to every price. */
export default function CurrencyPicker() {
  const { code } = useFx();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    // focus the current choice so arrow/tab navigation starts there
    root.current?.querySelector<HTMLButtonElement>("[aria-selected='true']")?.focus();
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div className="fx" ref={root}>
      <button
        type="button"
        className={cn("fx-btn", open && "open")}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`Currency: ${code}. Change currency`}
        data-cursor="Currency"
      >
        <span>{code}</span>
        <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden>
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </button>
      {open && (
        <div className="fx-menu" id={listId} role="listbox" aria-label="Currency">
          {CURRENCIES.map((c) => (
            <button
              key={c.code}
              type="button"
              role="option"
              aria-selected={c.code === code}
              className={cn("fx-opt", c.code === code && "on")}
              onClick={() => {
                setCurrency(c.code);
                setOpen(false);
              }}
            >
              <b>{c.code}</b>
              <span>{c.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
