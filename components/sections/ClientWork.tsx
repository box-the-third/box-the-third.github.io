"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { sectors, type WorkItem } from "@/content/portfolio";
import { useI18n } from "@/lib/i18n";

/**
 * Client Work: every live site, grouped by sector.
 *
 * Wide screens: an index on the left and a stage on the right that stays put while you scroll.
 * Whichever project is in the middle of the screen (or under the pointer) takes the stage:
 * its homepage in a browser window that leans toward the cursor, lit by its own colours.
 *
 * Narrow screens: the same groups as a list of identical cards.
 */

const host = (url?: string) => (url ? url.replace(/^https?:\/\//, "").replace(/\/$/, "") : "");
const pad = (n: number) => String(n).padStart(2, "0");
const EASE = [0.22, 1, 0.36, 1] as const;

function BrowserFrame({ item, eager }: { item: WorkItem; eager?: boolean }) {
  return (
    <div className="cw-browser">
      <div className="cw-bar" aria-hidden>
        <span className="cw-dots">
          <i />
          <i />
          <i />
        </span>
        <span className="cw-url">{host(item.link)}</span>
      </div>
      <div className="cw-shot">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.cover} alt={`${item.title} homepage`} loading={eager ? "eager" : "lazy"} decoding="async" />
      </div>
    </div>
  );
}

const Arrow = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
    <path d="M4 12 12 4M5.5 4H12v6.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function ClientWork({ items }: { items: WorkItem[] }) {
  const { t: tr } = useI18n();
  // groups in sector order, featured first inside each
  const groups = useMemo(
    () =>
      sectors
        .map((s) => ({
          ...s,
          items: items
            .filter((w) => w.sector === s.id)
            .sort((a, b) => Number(!!b.featured) - Number(!!a.featured) || (b.year ?? "").localeCompare(a.year ?? "")),
        }))
        .filter((g) => g.items.length),
    [items]
  );
  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const [active, setActive] = useState(0);
  const hovering = useRef(false);
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const list = useRef<HTMLOListElement>(null);
  const reduced = useReducedMotion();

  // The row crossing the middle of the screen takes the stage (unless the pointer is choosing).
  useEffect(() => {
    const els = rows.current.filter(Boolean) as HTMLLIElement[];
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (hovering.current) return;
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
      },
      { rootMargin: "-48% 0px -48% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [flat]);

  // Warm the cache once the section is near, so switching is instant.
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        flat.forEach((w) => {
          if (w.cover) new Image().src = w.cover;
        });
        io.disconnect();
      },
      { rootMargin: "600px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [flat]);

  // Stage tilt toward the pointer.
  const rx = useSpring(useMotionValue(0), { stiffness: 120, damping: 18 });
  const ry = useSpring(useMotionValue(0), { stiffness: 120, damping: 18 });
  const onStageMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 10);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 8);
  };
  const onStageLeave = () => {
    rx.set(0);
    ry.set(0);
  };

  const cur = flat[active] ?? flat[0];
  if (!cur) return null;
  let n = 0;

  return (
    <div className="cw">
      {/* ── index ── */}
      <ol className="cw-index" ref={list} onPointerLeave={() => (hovering.current = false)}>
        {groups.map((g) => (
          <li key={g.id} className="cw-group">
            <div className="cw-group-head">
              <span className="cw-group-label">{tr(g.label)}</span>
              <span className="cw-group-count">{pad(g.items.length)}</span>
            </div>
            <ol>
              {g.items.map((w) => {
                const i = n++;
                const on = i === active;
                return (
                  <li
                    key={w.id}
                    ref={(el) => {
                      rows.current[i] = el;
                    }}
                    data-i={i}
                    className={"cw-row" + (on ? " on" : "")}
                    onPointerEnter={(e) => {
                      if (e.pointerType !== "mouse") return;
                      hovering.current = true;
                      setActive(i);
                    }}
                  >
                    <a href={w.link} target="_blank" rel="noopener noreferrer" data-cursor="Visit ↗" onFocus={() => setActive(i)}>
                      <span className="cw-num">{pad(i + 1)}</span>
                      <span className="cw-name">
                        <b>{w.title}</b>
                        <small>{w.meta}</small>
                      </span>
                      <span className="cw-year">{w.year}</span>
                      <span className="cw-go">
                        <Arrow />
                      </span>
                    </a>

                    {/* narrow screens: the card replaces the stage */}
                    <a className="cw-card" href={w.link} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden>
                      <BrowserFrame item={w} />
                    </a>
                  </li>
                );
              })}
            </ol>
          </li>
        ))}
      </ol>

      {/* ── stage (wide screens) ── */}
      <div className="cw-stage-wrap" aria-hidden>
        <div className="cw-stage" onPointerMove={onStageMove} onPointerLeave={onStageLeave}>
          {/* ambient light: the site's own homepage, blurred into a glow */}
          <AnimatePresence initial={false}>
            <motion.img
              key={cur.id + "-glow"}
              className="cw-glow"
              src={cur.cover}
              alt=""
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.55 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7 }}
            />
          </AnimatePresence>

          <motion.div className="cw-tilt" style={{ rotateX: rx, rotateY: ry }}>
            <AnimatePresence initial={false} mode="popLayout">
              <motion.a
                key={cur.id}
                className="cw-window"
                href={cur.link}
                target="_blank"
                rel="noopener noreferrer"
                tabIndex={-1}
                data-cursor="Visit ↗"
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 70, z: -160, rotateX: 14 }}
                animate={{ opacity: 1, y: 0, z: 0, rotateX: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -40, z: -260, rotateX: -8 }}
                transition={{ duration: 0.65, ease: EASE }}
              >
                <BrowserFrame item={cur} eager />
              </motion.a>
            </AnimatePresence>
          </motion.div>

          <div className="cw-caption">
            <AnimatePresence initial={false} mode="wait">
              <motion.div
                key={cur.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.3, ease: EASE }}
              >
                <div className="cw-cap-top">
                  <span>{tr(sectors.find((s) => s.id === cur.sector)?.label ?? "")}</span>
                  <span>
                    {pad(active + 1)} / {pad(flat.length)}
                  </span>
                </div>
                <div className="cw-cap-title">{cur.title}</div>
                <div className="cw-tags">
                  {cur.tags?.map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                  <span className="cw-host">{host(cur.link)}</span>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
