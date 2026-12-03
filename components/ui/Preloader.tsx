"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { site } from "@/content/site";
import { preparePortal, type Portal } from "@/lib/portal";
import { VAULT_BEST, VAULT_SEEN } from "@/lib/intro";
import VaultIntro, { vaultFamilies, vaultFonts } from "@/components/ui/VaultIntro";

/**
 * Full-screen intro. The counter races 0→100 for everyone.
 *
 * Returning visitors: a combination dial turns with the counter, then the panel slides away.
 * Every tap spins it faster.
 * First visit to the home page: the counter cracks a vault. Tap (or Space / Enter) while the
 * needle is in the gold zone to set a tumbler; three open it. It is never a gate: leave it alone
 * and the vault cracks itself. Every ~8% draws a bolt, the door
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

// ── the game ──
// One entry per tumbler: zone width (deg), needle speed (deg/s, sign is direction).
const ROUNDS = [
  { width: 56, speed: 170 },
  { width: 46, speed: -205 },
  { width: 38, speed: 240 },
];
const SWEET = 0.34; // middle share of a zone that counts as perfect
const IDLE_MS = 6000; // stop playing this long and the vault takes over again
const QUICK_BOOST = 6; // returning visitors: percent per tap

type Result = { rank: "S" | "A" | "B" | "C"; secs: number; record: boolean };

const newGame = () => ({
  playing: false,
  pins: 0,
  misses: 0,
  perfects: 0,
  startedAt: 0,
  lastAt: 0,
  base: 0, // counter value when the player took over
  needle: 0,
  zone: 150,
  boost: 0,
});

const offset = (a: number, b: number) => ((((a - b) % 360) + 540) % 360) - 180;

const readBest = () => {
  try {
    return Number(localStorage.getItem(VAULT_BEST)) || 0;
  } catch {
    return 0;
  }
};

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

  const game = useRef(newGame());
  const loaded = useRef(0); // live counter, readable from event handlers
  const [pins, setPins] = useState(0);
  const [note, setNote] = useState(""); // last thing the game said
  const [result, setResult] = useState<Result | null>(null);
  const [combo, setCombo] = useState(0);
  const [best, setBest] = useState(0);

  useEffect(() => {
    const isVault = document.documentElement.dataset.intro === "vault";
    setVault(isVault);
    if (isVault && canvas.current && !prepared.current) prepared.current = preparePortal(canvas.current, CENTRE_Y);
    document.body.style.overflow = "hidden"; // lock scroll while the loader is up

    const g = (game.current = newGame());
    loaded.current = 0;
    setBest(readBest());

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
        if (g.playing && g.pins < ROUNDS.length && performance.now() - g.lastAt > IDLE_MS) {
          g.playing = false;
          setNote("");
        }
        if (g.playing || g.pins === ROUNDS.length) {
          // the player sets the pace: each tumbler is worth a third of what was left
          const target = g.pins === ROUNDS.length ? 100 : g.base + ((100 - g.base) * g.pins) / ROUNDS.length;
          if (n < target) n = Math.min(target, n + Math.max(1, Math.round((target - n) * 0.3)));
        } else {
          // ease toward 100
          n += Math.max(1, Math.round((100 - n) * 0.08));
        }
        n += g.boost;
        g.boost = 0;
        if (n >= 100) {
          n = 100;
          clearInterval(id);
          fonts.then(() => {
            if (cancelled) return;
            hold = setTimeout(() => (isVault ? setPhase("unlock") : setDone(true)), !isVault ? 380 : g.pins === ROUNDS.length ? 1100 : 250);
          });
        }
        loaded.current = n;
        setCount(Math.round(n));
      },
      isVault ? 125 : 90
    );
    return () => {
      cancelled = true;
      clearInterval(id);
      clearTimeout(hold);
    };
  }, []);

  // ── the game: sweep the needle, judge each tap ──
  useEffect(() => {
    if (vault === null || done || phase !== "load") return;
    const g = game.current;
    const el = root.current;
    if (!el) return;

    const place = () => {
      const r = ROUNDS[Math.min(g.pins, ROUNDS.length - 1)];
      el.style.setProperty("--zone", `${g.zone}deg`);
      el.style.setProperty("--zw", String(r.width));
      el.style.setProperty("--sw", String(r.width * SWEET));
    };
    let raf = 0;
    if (vault) {
      place();
      let last = performance.now();
      const tick = (now: number) => {
        const dt = Math.min(now - last, 50) / 1000;
        last = now;
        if (g.pins < ROUNDS.length) g.needle += ROUNDS[g.pins].speed * dt;
        el.style.setProperty("--needle", `${g.needle.toFixed(2)}deg`);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }

    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const flash = (colour: string) => {
      const f = el.querySelector<HTMLElement>(".pl-flash");
      if (!f) return;
      f.style.setProperty("--flash", colour);
      if (!calm) f.animate([{ opacity: 0.6 }, { opacity: 0 }], { duration: 420, easing: "ease-out" });
    };

    const tap = () => {
      if (loaded.current >= 100) return;
      if (!vault) {
        g.boost += QUICK_BOOST;
        setCombo((c) => c + 1);
        return;
      }
      if (g.pins === ROUNDS.length) return;
      const now = performance.now();
      if (!g.startedAt) g.startedAt = now;
      if (!g.playing) {
        g.playing = true;
        // measured so that the tumblers already set keep their share
        const share = g.pins / ROUNDS.length;
        g.base = Math.max(0, (loaded.current - 100 * share) / (1 - share));
      }
      g.lastAt = now;

      const r = ROUNDS[g.pins];
      const off = Math.abs(offset(g.needle, g.zone));
      if (off > r.width / 2) {
        g.misses++;
        setNote(off < r.width / 2 + 14 ? "So close" : "Missed, go again");
        flash("rgba(255, 70, 90, 0.55)");
        if (!calm)
          el.querySelector(".vt-tilt")?.animate(
            { translate: ["0 0", "-9px 3px", "8px -3px", "-5px 2px", "0 0"] },
            { duration: 280 }
          );
        return;
      }
      const perfect = off <= (r.width * SWEET) / 2;
      if (perfect) g.perfects++;
      g.pins++;
      setPins(g.pins);
      setNote(perfect ? "Perfect!" : "Got it");
      flash(perfect ? "rgba(255, 186, 8, 0.6)" : "rgba(0, 213, 224, 0.5)");
      navigator.vibrate?.(perfect ? [12, 30, 12] : 15);
      if (g.pins < ROUNDS.length) {
        g.zone = (g.zone + 110 + Math.random() * 140) % 360;
        place();
        return;
      }
      const secs = (now - g.startedAt) / 1000;
      const prev = readBest();
      const record = !prev || secs < prev;
      const rank = g.misses === 0 ? (g.perfects >= 2 ? "S" : "A") : g.misses <= 2 ? "B" : "C";
      setResult({ rank, secs, record });
      if (record) {
        setBest(secs);
        try {
          localStorage.setItem(VAULT_BEST, secs.toFixed(2));
        } catch {}
      }
    };

    const onSkip = (t: EventTarget | null) => t instanceof Element && !!t.closest(".pl-skip");
    const onDown = (e: PointerEvent) => {
      if (e.button === 0 && e.isPrimary && !onSkip(e.target)) tap();
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.key !== " " && e.key !== "Enter") || onSkip(e.target)) return;
      e.preventDefault(); // do not press links hidden behind the loader
      if (!e.repeat) tap();
    };
    el.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [vault, done, phase]);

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

  const label = result
    ? `Rank ${result.rank}, cracked in ${result.secs.toFixed(1)}s`
    : vault
      ? note || (count < 92 ? "Tap when the needle hits gold" : vaultLabel(count, phase))
      : combo > 0
        ? `Spin x${combo}`
        : "Tap to spin faster";
  const status = result?.record
    ? "New best time"
    : best > 0
      ? `Best crack ${best.toFixed(1)}s`
      : "";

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

          <div className="pl-flash" aria-hidden />

          <button type="button" className="pl-skip" data-cursor="Skip">
            Skip intro
          </button>

          <div className="pl-foot">
            <div className="pl-top">
              <div className="pl-name">{site.name}, Portfolio ’26</div>
              <div className="pl-hud">
                {status && <span>{status}</span>}
                <span className="pl-pins" aria-hidden>
                  {ROUNDS.map((_, i) => (
                    <i key={i} className={i < pins ? "on" : undefined} />
                  ))}
                </span>
              </div>
            </div>
            <div className="pl-row">
              <span className="pl-bar" />
              <span className="display pl-label" key={combo > 0 && !vault ? "combo" : label}>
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
