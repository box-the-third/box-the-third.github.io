"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { site } from "@/content/site";
import { preparePortal, type Portal } from "@/lib/portal";
import { VAULT_SEEN } from "@/lib/intro";
import VaultIntro, { vaultFamilies, vaultFonts } from "@/components/ui/VaultIntro";

/**
 * Full-screen intro. The counter races 0→100 for everyone.
 *
 * Returning visitors: a combination dial turns with the counter, then the panel slides away.
 * First visit to the home page: the counter cracks a vault. Every ~8% draws a bolt, the door
 * swings open onto Earth orbit at sunrise, 90s lettering drifts by in zero gravity, and an
 * eclipse opens onto the site.
 *
 * The inline script in app/layout.tsx picks the version before first paint by setting
 * `<html data-intro="vault">`; CSS keys off that, so neither version ever flashes.
 * Preview it any time with ?intro=vault.
 */

type Phase = "load" | "unlock" | "open" | "fly" | "reveal";

// How long each vault phase lasts, ms. Mirrored by the animations in app/vault.css.
const T = { unlock: 850, open: 1900, fly: 3400, reveal: 1300 };
const CENTRE_Y = 0.44; // vault centre, matches --cy in vault.css

/** Combination-lock motion: right, back left, right again. */
const dialAngle = (n: number) =>
  n < 40 ? n * 6 : n < 72 ? 240 - (n - 40) * 8 : -16 + (n - 72) * 7;

const vaultLabel = (n: number, phase: Phase) =>
  phase !== "load" || n >= 100
    ? "Open"
    : n < 38
      ? "Finding the combination"
      : n < 72
        ? "Lining up the tumblers"
        : "Drawing the bolts";

export default function Preloader() {
  const [count, setCount] = useState(0);
  const [done, setDone] = useState(false);
  const [phase, setPhase] = useState<Phase>("load");
  // null until mounted: the server renders both, CSS shows the right one.
  const [vault, setVault] = useState<boolean | null>(null);
  const [skipped, setSkipped] = useState(false);

  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const portal = useRef<Portal | null>(null);
  const prepared = useRef<ReturnType<typeof preparePortal>>(null);

  useEffect(() => {
    const isVault = document.documentElement.dataset.intro === "vault";
    setVault(isVault);
    if (isVault && canvas.current && !prepared.current) prepared.current = preparePortal(canvas.current, CENTRE_Y);
    document.body.style.overflow = "hidden"; // lock scroll while the loader is up

    let cancelled = false;
    let hold: ReturnType<typeof setTimeout>;
    // Lettering must be ready before we fly past it (but never wait long for it).
    const fonts = isVault
      ? Promise.race([
          Promise.all(vaultFamilies.map((f) => document.fonts.load(`40px ${f}`))).catch(() => {}),
          new Promise((r) => setTimeout(r, 5000)),
        ])
      : Promise.resolve();

    let n = 0;
    const id = setInterval(
      () => {
        // ease toward 100
        n += Math.max(1, Math.round((100 - n) * 0.08));
        if (n >= 100) {
          n = 100;
          clearInterval(id);
          fonts.then(() => {
            if (cancelled) return;
            hold = setTimeout(() => (isVault ? setPhase("unlock") : setDone(true)), isVault ? 250 : 380);
          });
        }
        setCount(n);
      },
      isVault ? 75 : 90
    );
    return () => {
      cancelled = true;
      clearInterval(id);
      clearTimeout(hold);
    };
  }, []);

  // ── vault timeline ──
  useEffect(() => {
    if (!vault || phase === "load" || done) return;
    let next: ReturnType<typeof setTimeout>;
    if (phase === "unlock") {
      if (!portal.current) portal.current = prepared.current?.() ?? null;
      if (!portal.current) root.current?.setAttribute("data-nogl", "");
      next = setTimeout(() => setPhase("open"), T.unlock);
    } else if (phase === "open") {
      portal.current?.speed(0.6);
      try {
        localStorage.setItem(VAULT_SEEN, "1");
      } catch {}
      next = setTimeout(() => setPhase("fly"), T.open);
    } else if (phase === "fly") {
      portal.current?.speed(0.85);
      next = setTimeout(() => setPhase("reveal"), T.fly);
    } else {
      portal.current?.speed(1.1);
      portal.current?.exit(T.reveal);
      next = setTimeout(() => setDone(true), T.reveal);
    }
    return () => clearTimeout(next);
  }, [vault, phase, done]);

  // Vault only: lean toward the pointer, and let people out early.
  useEffect(() => {
    if (!vault || done) return;
    const skip = () => {
      try {
        localStorage.setItem(VAULT_SEEN, "1");
      } catch {}
      setSkipped(true);
      setDone(true);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && skip();
    const onMove = (e: PointerEvent) => {
      root.current?.style.setProperty("--mx", (e.clientX / innerWidth - 0.5).toFixed(3));
      root.current?.style.setProperty("--my", (e.clientY / innerHeight - 0.5).toFixed(3));
    };
    const btn = root.current?.querySelector(".pl-skip");
    btn?.addEventListener("click", skip);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      btn?.removeEventListener("click", skip);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointermove", onMove);
    };
  }, [vault, done]);

  useEffect(() => {
    if (!done) return;
    document.body.style.overflow = "";
    window.dispatchEvent(new Event("preloader:done"));
  }, [done]);

  const leave = () => {
    portal.current?.destroy();
    portal.current = null;
    document.documentElement.removeAttribute("data-intro");
  };

  const label = vault ? vaultLabel(count, phase) : "Loading experience";

  return (
    <AnimatePresence onExitComplete={leave}>
      {!done && (
        <motion.div
          key="preloader"
          ref={root}
          className={`pl ${vaultFonts}`}
          data-phase={phase}
          data-lenis-prevent
          exit={vault ? { opacity: 0 } : { y: "-100%" }}
          transition={vault ? { duration: skipped ? 0.45 : 0.12 } : { duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
          style={{ "--p": count / 100, "--dial": `${dialAngle(count)}deg` } as React.CSSProperties}
        >
          {vault !== false && <VaultIntro canvasRef={canvas} />}
          {!vault && (
            <svg className="pl-dial" viewBox="0 0 400 400" aria-hidden>
              <g className="pl-dial-spin">
                {Array.from({ length: 100 }, (_, i) => (
                  <line
                    key={i}
                    x1="200"
                    x2="200"
                    y1="6"
                    y2={i % 10 === 0 ? 34 : i % 5 === 0 ? 24 : 18}
                    transform={`rotate(${(i * 3.6).toFixed(1)} 200 200)`}
                    className={i < count ? "on" : undefined}
                  />
                ))}
              </g>
              <circle cx="200" cy="200" r="146" className="pl-dial-ring" />
              <circle cx="200" cy="200" r="146" pathLength={100} className="pl-dial-arc" />
              <g className="pl-dial-spin rev">
                {Array.from({ length: 12 }, (_, i) => (
                  <line key={i} x1="200" x2="200" y1="76" y2="96" transform={`rotate(${i * 30} 200 200)`} />
                ))}
              </g>
            </svg>
          )}

          <button type="button" className="pl-skip" data-cursor="Skip">
            Skip intro
          </button>

          <div className="pl-foot">
            <div className="pl-name">{site.name}, Portfolio ’26</div>
            <div className="pl-row">
              <span className="pl-bar" />
              <span className="display pl-label" key={label}>
                {label}
              </span>
              <span className="display pl-count">
                {count}
                <span className="pl-pct">%</span>
              </span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
