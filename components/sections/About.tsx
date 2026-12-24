"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { site } from "@/content/site";
import { useI18n } from "@/lib/i18n";
import { Reveal, RevealText } from "@/components/ui/Reveal";
import StatCounter from "@/components/ui/StatCounter";

/**
 * About: a large portrait that the scroll drives like a camera.
 * Scrolling down pans the photo left to right (up reverses it) and brings the colour up as the frame reaches the middle of the screen.
 */
// 3:4 portrait in two sizes; the browser picks by frame width and screen density.
const PHOTO = {
  src: "/assets/nahiyan-portrait-1200.webp",
  srcSet: "/assets/nahiyan-portrait-1200.webp 1200w, /assets/nahiyan-portrait.webp 1800w",
  // the pan layer is 130% of the frame: about 55vw on desktop, 120vw when stacked
  sizes: "(min-width: 861px) 55vw, 120vw",
};

function Portrait() {
  const { t } = useI18n();
  const frame = useRef<HTMLDivElement>(null);
  // Server can't know the motion preference; switch after mount so hydration matches.
  const prefersStill = useReducedMotion() ?? false;
  const [still, setStill] = useState(false);
  useEffect(() => setStill(prefersStill), [prefersStill]);

  // 0 when the frame's top enters at the bottom of the screen, 1 when its bottom leaves the top.
  // Measured from the frame's on-screen box: useScroll's target offsets don't account for the
  // root zoom on desktop, which made the pan run late.
  const progress = useMotionValue(0);
  const measure = () => {
    const el = frame.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const v = (window.innerHeight - r.top) / (window.innerHeight + r.height);
    progress.set(Math.min(1, Math.max(0, v)));
  };
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", measure);
  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const p = useSpring(progress, { stiffness: 140, damping: 30, mass: 0.4 });
  const x = useTransform(p, [0, 1], ["-11%", "11%"]);
  const color = useTransform(p, [0.2, 0.45, 0.8, 1], [0, 1, 1, 0.35]);
  const capX = useTransform(p, [0, 1], ["-18px", "18px"]);

  return (
    <div className="about-portrait" ref={frame}>
      <motion.div className="about-pan" style={still ? undefined : { x }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="about-img mono" {...PHOTO} alt={site.name} loading="lazy" decoding="async" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <motion.img
          className="about-img"
          {...PHOTO}
          alt=""
          aria-hidden
          loading="lazy"
          style={{ opacity: still ? 1 : color }}
        />
      </motion.div>
      <motion.div className="about-tag" style={still ? undefined : { x: capX }}>
        <span>{t("Founder")}</span>
        <b>{site.brand}</b>
      </motion.div>
    </div>
  );
}

export default function About() {
  const { t } = useI18n();
  return (
    <section className="section" id="about" style={{ background: "var(--bg-2)" }}>
      <div className="container">
        <div className="about-grid">
          <Reveal className="about-portrait-wrap" y={60}>
            <Portrait />
          </Reveal>

          <div className="about-body">
            <div className="eyebrow" style={{ marginBottom: 18 }}>
              {t("About")}
            </div>
            <h2 className="sec-title about-title">
              <RevealText text={t("Marketing meets")} as="span" />
              <br />
              <em>
                <RevealText text={t("engineering.")} as="span" delay={0.08} />
              </em>
            </h2>
            <Reveal delay={0.1}>
              <p>{t(site.intro)}</p>
              <p>
                {t("Founder of")} {site.brand}.{" "}
                {t(
                  "From high-converting frontends to UGC video campaigns and AI-assisted automation, I turn strategy into systems that actually move numbers, for students, brands and myself."
                )}
              </p>
            </Reveal>

            <ul className="creds">
              {site.credentials.map((c, i) => (
                <li key={c} className="cred">
                  <span className="idx">0{i + 1}</span>
                  {t(c)}
                </li>
              ))}
            </ul>

            <Reveal delay={0.15}>
              <div className="about-actions">
                <a
                  href={site.cv}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn solid"
                  data-cursor="Open"
                >
                  <span>{t("Download CV ↓")}</span>
                </a>
                <a
                  href="/assets/Nahiyan-IbnErshad-1730667985914-Psychometric.pdf"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn"
                  data-cursor="Open"
                >
                  <span>{t("Psychometrics ↗")}</span>
                </a>
              </div>
            </Reveal>
          </div>
        </div>

        <div className="stats">
          {site.stats.map((s) => (
            <Reveal key={s.label} className="stat">
              <div className="num">
                <StatCounter value={s.value} suffix={s.suffix} />
              </div>
              <div className="lbl">{t(s.label)}</div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
