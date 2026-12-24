"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { serviceGroups, services, tierBdt, type Service } from "@/content/services";
import { money, useFx } from "@/lib/fx";
import CurrencyPicker from "@/components/ui/CurrencyPicker";
import { cn } from "@/lib/utils";
import { getSupabase } from "@/lib/supabase";
import { addToCart, readPending } from "@/lib/cart";
import { requestFistBump } from "@/lib/perks";
import { useAuth } from "@/components/providers/AuthProvider";
import { useI18n } from "@/lib/i18n";
import { Reveal, RevealText } from "@/components/ui/Reveal";
import ServiceIcon from "@/components/ui/ServiceIcon";
import { sfxTransform, unlockAudio } from "@/lib/sfx";

const easeOut = [0.22, 1, 0.36, 1] as const;

// Which Studio agent supports each service.
const STUDIO_AGENT: Record<string, { hash: string; label: string }> = {
  business_card: { hash: "cards", label: "Photo Cards" },
  cv_writing: { hash: "cv", label: "CV Agent" },
  sop_writing: { hash: "sop", label: "SOP Agent" },
  partnership_outreach: { hash: "outreach", label: "Outreach Agent" },
  portfolio_website: { hash: "handoff", label: "Design Handoff" },
  digital_cards: { hash: "cards", label: "Photo Cards" },
  content_strategy: { hash: "social", label: "Social Poster" },
};

export default function Services() {
  const [openId, setOpenId] = useState<string | null>(services[0].id);
  const { code, rates } = useFx();
  const price = (bdt: number) => money(bdt, code, rates);
  const [added, setAdded] = useState<Set<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; kind: "ok" | "err" } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { session } = useAuth();
  const { t: tr } = useI18n();

  const toggle = (id: string) => {
    unlockAudio();
    sfxTransform(openId === id ? "close" : "open");
    setOpenId((prev) => (prev === id ? null : id));
  };

  // Let other parts of the site open a specific service and scroll to it
  // (e.g. the welcome gate's "What do you need help with?" picks).
  useEffect(() => {
    const openById = (id?: string) => {
      if (!id || !services.some((s) => s.id === id)) return;
      setOpenId(id);
      // Scroll to the panel once it has settled. Compute the absolute target at
      // call time (the previously-open panel collapses above it and shifts the
      // layout), and correct once more in case anything moves late.
      const scrollToPanel = () => {
        const el = document.getElementById(`svc-${id}`);
        if (!el) return;
        const y = el.getBoundingClientRect().top + window.scrollY - 90;
        const lenis = (window as unknown as { lenis?: { scrollTo: (t: number, o?: object) => void } }).lenis;
        if (lenis) lenis.scrollTo(y);
        else window.scrollTo({ top: y, behavior: "smooth" });
      };
      setTimeout(scrollToPanel, 560);
      setTimeout(scrollToPanel, 1150);
    };
    const onEvt = (e: Event) => openById((e as CustomEvent).detail?.id);
    window.addEventListener("services:open", onEvt as EventListener);
    if (window.location.hash.startsWith("#svc-")) openById(window.location.hash.slice(5));
    return () => window.removeEventListener("services:open", onEvt as EventListener);
  }, []);

  // Seed the "added" ticks from the visitor's existing cart (if signed in).
  useEffect(() => {
    let alive = true;
    const sync = () => {
      if (!session) {
        setAdded(new Set(readPending())); // picks saved before signing in
        return;
      }
      getSupabase()
        .from("selections")
        .select("package_id")
        .eq("user_id", session.user.id)
        .then(({ data }) => {
          if (data && alive) {
            setAdded(new Set(data.map((r) => r.package_id).filter(Boolean) as string[]));
          }
        });
    };
    sync();
    window.addEventListener("cart:changed", sync);
    return () => {
      alive = false;
      window.removeEventListener("cart:changed", sync);
    };
  }, [session]);

  const showToast = (msg: string, kind: "ok" | "err" = "ok") => {
    setToast({ msg, kind });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  };

  async function handleAdd(id: string) {
    if (busyId) return;
    setBusyId(id);
    const res = await addToCart(id, session);
    setBusyId(null);
    if (res.status === "added" || res.status === "exists" || res.status === "needs-auth") {
      setAdded((prev) => new Set(prev).add(id));
    }
    if (res.status === "added") requestFistBump(services.find((s) => s.tiers.some((t) => t.id === id))?.verb);
    if (res.status === "needs-auth") {
      window.dispatchEvent(new Event("auth:open"));
    }
    showToast(res.message, res.status === "error" ? "err" : "ok");
  }

  return (
    <section className="section" id="services">
      <div className="container">
        <div className="svc-head">
          <div>
            <div className="eyebrow" style={{ marginBottom: 18 }}>
              {tr("Services")}
            </div>
            <h2 className="sec-title">
              <RevealText text={tr("Know exactly")} as="span" />{" "}
              <em>
                <RevealText text={tr("what you get.")} as="span" delay={0.08} />
              </em>
            </h2>
            <p className="sec-sub" style={{ marginTop: 18 }}>
              {tr(
                "Every service is a walk-through: how to do it yourself, why work with me, and the price. Add a plan to your cart and send your request from the dashboard."
              )}
            </p>
          </div>
        </div>

        {serviceGroups.map((g, gi) => {
          const base = g.baseTier ? tierBdt(g.baseTier) : 0;
          const from = Math.min(
            ...g.items.filter((s) => !s.addon).flatMap((s) => s.tiers.map((t) => t.bdt)).filter((b) => b > 0)
          );
          return (
            <div className="svc-group" key={g.id} id={`services-${g.id}`}>
              <Reveal>
                <header className="svc-group-head">
                  <span className="svc-group-n">{String(gi + 1).padStart(2, "0")}</span>
                  <div className="svc-group-text">
                    <h3 className="svc-group-title">{tr(g.title)}</h3>
                    <p className="svc-group-kicker">{tr(g.kicker)}</p>
                    {g.id === "career" && (
                      <a href="/StudyAbroadPage.html" className="svc-group-link" data-cursor="Open">
                        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
                          <circle cx="12" cy="12" r="9.5" />
                          <path d="M2.5 12h19M12 2.5c2.6 2.6 4 6 4 9.5s-1.4 6.9-4 9.5c-2.6-2.6-4-6-4-9.5s1.4-6.9 4-9.5z" />
                        </svg>
                        {tr("Open the Study Abroad hub")}
                        <span aria-hidden>↗</span>
                      </a>
                    )}
                  </div>
                  <div className="svc-group-from">
                    <small>{base ? tr("Website from") : tr("From")}</small>
                    <b>{price(from)}</b>
                    {base > 0 && <small>{tr("+ add-ons below")}</small>}
                  </div>
                </header>
              </Reveal>

              <div className="svc-list">
                {g.items.map((s, i) => (
                  <Reveal key={s.id} delay={Math.min(i, 5) * 0.04}>
                    <ServicePanel
                      s={s}
                      n={i + 1}
                      open={openId === s.id}
                      onToggle={() => toggle(s.id)}
                      price={price}
                      base={s.addon ? base : 0}
                      added={added}
                      busyId={busyId}
                      onAdd={handleAdd}
                    />
                  </Reveal>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            className={cn("cart-toast", toast.kind)}
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.3, ease: easeOut }}
            role="status"
          >
            {toast.msg}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function ServicePanel({
  s,
  n,
  open,
  onToggle,
  price,
  base,
  added,
  busyId,
  onAdd,
}: {
  s: Service;
  n: number;
  open: boolean;
  onToggle: () => void;
  price: (bdt: number) => string;
  /** Website Basic price, for add-ons */
  base: number;
  added: Set<string>;
  busyId: string | null;
  onAdd: (id: string) => void;
}) {
  const { t: tr } = useI18n();
  const plus = s.addon ? "+" : "";
  const lowest = Math.min(...s.tiers.map((t) => t.bdt));
  return (
    <article id={`svc-${s.id}`} className={cn("svc-panel", open && "open", s.featured && "featured")}>
      <button className="svc-panel-head" onClick={onToggle} aria-expanded={open}>
        <span className="svc-index">{String(n).padStart(2, "0")}</span>
        <span className="svc-icon">
          <ServiceIcon name={s.icon} size={26} />
        </span>
        <span className="svc-headtext">
          <span className="svc-verb">
            {tr(s.verb)}
            {s.addon && <em className="svc-addon-chip">{tr("Add-on")}</em>}
            {s.badge && <em className="svc-badge">{tr(s.badge)}</em>}
          </span>
          <span className="svc-teaser">{tr(s.teaser)}</span>
        </span>
        <span className="svc-from">
          {lowest > 0 && s.tiers.length > 1 ? tr("from") + " " : ""}
          {lowest > 0 && plus}
          {price(lowest)}
        </span>
        <span className="svc-toggle" aria-hidden>
          <span />
          <span />
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            className="svc-body-wrap"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.45, ease: easeOut }}
            style={{ overflow: "hidden" }}
          >
            <div
              className="svc-body"
              onMouseMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
                e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
              }}
            >
              <span className="svc-glow" aria-hidden />
              <p className="svc-blurb">{tr(s.blurb)}</p>

              {STUDIO_AGENT[s.id] && (
                <a
                  className="svc-agent-link"
                  href={`/studio/#${STUDIO_AGENT[s.id].hash}`}
                  title={`Open the ${STUDIO_AGENT[s.id].label} in Agent Studio`}
                >
                  {tr("Try the")} {tr(STUDIO_AGENT[s.id].label)}
                  <span aria-hidden>→</span>
                </a>
              )}

              <div className="svc-cols">
                <div className="svc-block">
                  <div className="svc-block-label">
                    <span className="svc-step-n">01</span> {tr("Do it yourself")}
                  </div>
                  <ol className="svc-steps">
                    {s.diy.map((d, idx) => (
                      <li key={idx}>{tr(d)}</li>
                    ))}
                  </ol>
                </div>
                <div className="svc-block">
                  <div className="svc-block-label">
                    <span className="svc-step-n">02</span> {tr("Why work with me")}
                  </div>
                  <ul className="svc-why">
                    {s.why.map((w, idx) => (
                      <li key={idx}>{tr(w)}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="svc-pricing">
                <div className="svc-price-head">
                  <div className="svc-block-label">
                    <span className="svc-step-n">03</span> {tr("Pricing")}
                  </div>
                  <CurrencyPicker />
                </div>
                {s.addon && base > 0 && (
                  <p className="svc-addon-note">
                    {tr("Added on top of Website Basic")} ({price(base)}).
                  </p>
                )}
                <div className="svc-tiers2">
                  {s.tiers.map((t) => {
                    const isAdded = added.has(t.id);
                    const [name, ...rest] = t.label.split(", ");
                    return (
                      <div className="svc-tier" key={t.id}>
                        <span className="svc-tier-label">
                          <b>{tr(name)}</b>
                          {rest.length > 0 && <span>{tr(rest.join(", "))}</span>}
                        </span>
                        <span className="svc-tier-right">
                          <span className="svc-tier-price">
                            {plus}
                            {price(t.bdt)}
                          </span>
                          <button
                            className={cn("svc-add", isAdded && "added")}
                            onClick={() => onAdd(t.id)}
                            disabled={busyId === t.id}
                            aria-label={isAdded ? `${s.verb} ${t.label} added to cart` : `Add ${s.verb} ${t.label} to cart`}
                            title={isAdded ? tr("In your cart") : tr("Add to cart")}
                          >
                            {isAdded ? "✓" : "+"}
                          </button>
                        </span>
                      </div>
                    );
                  })}
                </div>
                <p className="svc-cart-note">
                  {tr("Added plans land in your")}{" "}
                  <a href="/dashboard/">{tr("dashboard cart")}</a>, {tr("where you can send")}{" "}
                  {s.cta.toLowerCase().startsWith("book") ? tr("your booking") : tr("your request")}.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}
