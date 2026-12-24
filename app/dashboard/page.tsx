"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useI18n } from "@/lib/i18n";
import {
  getProfile,
  getSelections,
  removeSelection,
  resolvePending,
  markRequestSent,
  Profile,
  Selection,
} from "@/lib/dashboard";
import { Reveal } from "@/components/ui/Reveal";
import { formatPrice } from "@/content/services";
import { BUMP, markBumpUsed, requestFistBump, useBumpActive } from "@/lib/perks";
import { AnimatePresence, motion } from "framer-motion";
import StatsCard, {
  BagIcon,
  CoinIcon,
  ClockIcon,
  ChatIcon,
  HomeIcon,
  CartIcon,
  SendIcon,
  UserIcon,
} from "@/components/dashboard/StatsCard";
import "./glass.css";

type Tab = "home" | "cart" | "request" | "account";
const TABS: { id: Tab; label: string; icon: JSX.Element }[] = [
  { id: "home", label: "Home", icon: <HomeIcon /> },
  { id: "cart", label: "Cart", icon: <CartIcon /> },
  { id: "request", label: "Request", icon: <SendIcon /> },
  { id: "account", label: "Account", icon: <UserIcon /> },
];

const WHATSAPP = "8801300984267";
const FORMSPREE = "https://formspree.io/f/mjkarwza";

export default function DashboardPage() {
  const { user, loading, signOut } = useAuth();
  const { t: tr } = useI18n();

  const [loadingCart, setLoadingCart] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [cart, setCart] = useState<Selection[]>([]);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const [profession, setProfession] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<{ kind: "ok" | "err" | ""; msg: string }>({ kind: "", msg: "" });
  const [sent, setSent] = useState<null | "email" | "whatsapp">(null);
  const [tab, setTab] = useState<Tab>("home");
  const touched = useRef(false); // stop clobbering the user's edits on cart refresh
  const bump = useBumpActive(); // 5% fist-bump discount, unlocked by Temu Bhodbhar

  // Deep link: /dashboard/?tab=request (Temu Bhodbhar's "Finish my request" button).
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t && TABS.some((x) => x.id === t)) setTab(t as Tab);
  }, []);

  const firstName = profile?.full_name ? profile.full_name.split(" ")[0] : "";

  const cartLines = useCallback(
    (list: Selection[]) =>
      list.length
        ? list
            .map((s) => `- ${s.packages?.service_name || "Service"} (${s.packages?.tier_label || ""})`)
            .join("\n")
        : "- (add a service from the site first)",
    []
  );

  const buildTemplate = useCallback(
    (list: Selection[], name: string) =>
      [
        "Hi Nahiyan,",
        "",
        "I'd like to move forward with:",
        cartLines(list),
        "",
        "What I'm applying for: [the role, program or goal you're targeting]",
        "Why I need this: [a sentence on why this matters to you]",
        "My timeline: [when you need it done]",
        "",
        "Looking forward to hearing from you.",
        "",
        name,
      ]
        .join("\n")
        .trim(),
    [cartLines]
  );

  // Gate: once auth has resolved, bounce anonymous visitors to sign in.
  useEffect(() => {
    if (!loading && !user) window.location.href = "/login/";
  }, [loading, user]);

  // Load the profile + cart once we know who the user is.
  useEffect(() => {
    if (!user) return;
    let alive = true;
    (async () => {
      try {
        const [prof, list] = await Promise.all([
          getProfile(user.id).catch(() => null),
          (async () => {
            try {
              // Plans picked before signing up just landed in the account: time for the fist bump.
              if ((await resolvePending(user.id)) > 0) requestFistBump();
            } catch {
              /* best-effort */
            }
            return getSelections(user.id).catch(() => []);
          })(),
        ]);
        if (!alive) return;
        setProfile(prof);
        setCart(list);
        if (!touched.current) setMessage(buildTemplate(list, prof?.full_name || ""));
      } catch (e) {
        console.error("[dashboard] load failed", e);
        if (alive) setLoadError(tr("We couldn't load your dashboard. Please refresh and try again."));
      } finally {
        if (alive) setLoadingCart(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [user, buildTemplate]);

  async function reloadCart() {
    if (!user) return;
    const list = await getSelections(user.id);
    setCart(list);
    window.dispatchEvent(new Event("cart:changed"));
    if (!touched.current) setMessage(buildTemplate(list, profile?.full_name || ""));
  }

  async function handleRemove(id: string) {
    setRemovingId(id);
    await removeSelection(id);
    await reloadCart();
    setRemovingId(null);
  }

  function fullMessage() {
    return (
      (profession.trim() ? `Applying for: ${profession.trim()}\n\n` : "") +
      message.trim() +
      (bump ? `\n\nFist-bump discount: ${BUMP.pct}% off (code ${BUMP.code})` : "")
    );
  }

  async function sendRequest() {
    if (!user) return;
    if (!message.trim()) {
      setStatus({ kind: "err", msg: tr("Please write a short message first.") });
      return;
    }
    setSending(true);
    setStatus({ kind: "", msg: tr("Sending your request…") });

    const fd = new FormData();
    fd.append("name", profile?.full_name || "");
    fd.append("email", user.email || "");
    fd.append("_replyto", user.email || "");
    fd.append("_subject", `New service request from ${profile?.full_name || user.email}`);
    fd.append("cart", cartLines(cart));
    fd.append("message", fullMessage());
    if (bump) fd.append("discount", `${BUMP.pct}% fist-bump discount (${BUMP.code})`);

    try {
      const res = await fetch(FORMSPREE, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: fd,
      });
      if (!res.ok) throw new Error("send failed");
      await markRequestSent(user.id, fullMessage());
      markBumpUsed();
      setStatus({ kind: "", msg: "" });
      setSent("email");
      await reloadCart();
    } catch {
      setStatus({
        kind: "err",
        msg: tr("Could not send via email. Please try the WhatsApp button instead."),
      });
    } finally {
      setSending(false);
    }
  }

  function sendWhatsApp() {
    if (!user) return;
    if (!message.trim()) {
      setStatus({ kind: "err", msg: tr("Please write a short message first.") });
      return;
    }
    window.open(
      `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(fullMessage())}`,
      "_blank",
      "noopener"
    );
    markRequestSent(user.id, fullMessage());
    markBumpUsed();
    setSent("whatsapp");
    reloadCart();
  }

  function backToDashboard() {
    setSent(null);
    setTab("home");
    setStatus({ kind: "", msg: "" });
    touched.current = false;
    setMessage(buildTemplate(cart, profile?.full_name || ""));
  }

  // Derived numbers for the stat tiles.
  const totalBdt = cart.reduce((n, s) => n + Number(s.packages?.price_bdt || 0), 0);
  // The discount applies to what's still waiting to be requested.
  const openBdt = cart.filter((s) => s.status === "submitted").reduce((n, s) => n + Number(s.packages?.price_bdt || 0), 0);
  const discountBdt = bump ? (openBdt * BUMP.pct) / 100 : 0;
  const awaiting = cart.filter((s) => s.status === "submitted").length;
  const contacted = cart.filter((s) => s.status === "contacted").length;

  // Auth still resolving, or the redirect for anonymous users is in flight.
  if (loading || !user) {
    return (
      <section className="section glass-dash" id="dashboard">
        <GlassScene />
        <div className="container">
          <div className="dash-loading">{tr("Loading your dashboard…")}</div>
        </div>
      </section>
    );
  }

  const accountCard = (
    <div className="glass-card dash-card">
      <div className="dash-card-label">
        <span className="svc-step-n">01</span> {tr("Account")}
      </div>
      <div className="dash-profile">
        <div className="dash-profile-row">
          <span className="dash-profile-k">{tr("Name")}</span>
          <span className="dash-profile-v">{profile?.full_name || tr("Not set")}</span>
        </div>
        <div className="dash-profile-row">
          <span className="dash-profile-k">{tr("Email")}</span>
          <span className="dash-profile-v">{user.email}</span>
        </div>
        <div className="dash-profile-row">
          <span className="dash-profile-k">{tr("Member since")}</span>
          <span className="dash-profile-v">
            {user.created_at
              ? new Date(user.created_at).toLocaleDateString(tr("en-US"), {
                  month: "long",
                  year: "numeric",
                })
              : "—"}
          </span>
        </div>
      </div>
      <button className="btn dash-signout glass-btn" onClick={signOut} data-cursor="Out">
        <span>{tr("Sign out")}</span>
      </button>
    </div>
  );

  const cartCard = (
    <div className="glass-card dash-card">
      <div className="dash-card-label">
        <span className="svc-step-n">02</span> {tr("Your cart")}
      </div>
      {loadingCart ? (
        <div className="dash-empty">{tr("Loading your cart…")}</div>
      ) : cart.length === 0 ? (
        <div className="dash-empty">
          {tr("Your cart is empty.")} <a href="/#services">{tr("Browse services")}</a> {tr("to add one.")}
        </div>
      ) : (
        <ul className="dash-cart">
          {cart.map((s) => (
            <li className="dash-cart-item" key={s.id}>
              <span className="dash-cart-info">
                <strong>{s.packages?.service_name || "Service"}</strong>
                <span>{s.packages?.tier_label || ""}</span>
              </span>
              <span className="dash-cart-meta">
                <span className="dash-cart-price">
                  {formatPrice(Number(s.packages?.price_bdt || 0), "USD")}
                </span>
                <span className={`dash-badge ${s.status}`}>{tr(s.status.replace(/_/g, " "))}</span>
                <button
                  className="dash-remove"
                  onClick={() => handleRemove(s.id)}
                  disabled={removingId === s.id}
                  aria-label={tr("Remove from cart")}
                  title={tr("Remove from cart")}
                >
                  ✕
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {discountBdt > 0 && (
        <div className="dash-bump">
          <span>👊 {tr("Fist-bump discount,")} {BUMP.pct}% {tr("off")}</span>
          <strong>−{formatPrice(discountBdt, "USD")}</strong>
        </div>
      )}
      {cart.length > 0 && tab === "cart" && (
        <button className="btn solid glass-cta" onClick={() => setTab("request")} data-cursor="Next">
          <span>{tr("Send request →")}</span>
        </button>
      )}
    </div>
  );

  const requestCard = sent ? (
    <div className="glass-card dash-card dash-thankyou">
      <div className="dash-thankyou-mark" aria-hidden>
        ✓
      </div>
      <h3>{tr("Thank you")}{firstName ? `, ${firstName}` : ""}.</h3>
      <p>
        {sent === "whatsapp"
          ? tr("Your request is ready in WhatsApp — hit send there and Nahiyan will get back to you.")
          : tr("Your request is on its way.")}{" "}
        {tr("Nahiyan reviews every request personally and replies over email or WhatsApp, usually within 24 hours.")}
      </p>
      <button className="btn solid" onClick={backToDashboard} data-cursor="Back">
        <span>← {tr("Back to your dashboard")}</span>
      </button>
    </div>
  ) : (
    <div className="glass-card dash-card dash-request-card">
      <div className="dash-card-label">
        <span className="svc-step-n">03</span> {tr("Send your request")}
      </div>
      {discountBdt > 0 && (
        <p className="dash-bump-note">
          👊 {tr("Your")} {BUMP.pct}% {tr("fist-bump discount is locked in. Send this request to use it: you'll save")}{" "}
          {formatPrice(discountBdt, "USD")}.
        </p>
      )}
      <p className="dash-hint">
        {tr("Tell Nahiyan what you need and why. He reviews every request personally and replies over email or WhatsApp.")}
      </p>

      <div className="field">
        <label htmlFor="req-profession">{tr("What are you applying for? (optional)")}</label>
        <input
          id="req-profession"
          value={profession}
          onChange={(e) => setProfession(e.target.value)}
          placeholder={tr("e.g. Software Engineer role, Master's in the UK")}
        />
      </div>
      <div className="field">
        <label htmlFor="req-message">{tr("Your message")}</label>
        <textarea
          id="req-message"
          value={message}
          onChange={(e) => {
            touched.current = true;
            setMessage(e.target.value);
          }}
          placeholder={tr("Add a service to your cart, then tell Nahiyan a bit about your goal.")}
          style={{ minHeight: 200 }}
        />
      </div>

      <div className="dash-req-actions">
        <button className="btn solid" onClick={sendRequest} disabled={sending} data-cursor="Send">
          <span>{sending ? tr("Sending…") : tr("Send request →")}</span>
        </button>
        <button className="btn dash-wa" onClick={sendWhatsApp} data-cursor="WhatsApp">
          <span>{tr("Send on WhatsApp")}</span>
        </button>
        <button
          className="dash-reset"
          onClick={() => {
            touched.current = false;
            setMessage(buildTemplate(cart, profile?.full_name || ""));
          }}
        >
          {tr("Reset template")}
        </button>
      </div>
      {status.msg && <p className={`form-status ${status.kind}`}>{status.msg}</p>}
    </div>
  );

  return (
    <section className="section glass-dash" id="dashboard">
      <GlassScene />
      <div className="container">
        {loadError && (
          <div className="dash-error glass-card" role="alert">
            {loadError}
          </div>
        )}

        <Reveal>
          <div className="dash-top">
            <div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="dash-logo" src="/assets/yasnav.png" alt="YAS Beyond Education" />
              <div className="eyebrow" style={{ marginTop: 20, marginBottom: 16 }}>
                {tr("Client Dashboard")}
              </div>
              <h1 className="sec-title">
                {tr("Welcome back")}{firstName ? <>, <em>{firstName}.</em></> : <em>.</em>}
              </h1>
            </div>
          </div>
        </Reveal>

        {/* Pill tab bar */}
        <nav className="glass-tabs" aria-label="Dashboard sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              className={`glass-tab${tab === t.id ? " active" : ""}`}
              onClick={() => setTab(t.id)}
              aria-current={tab === t.id ? "page" : undefined}
            >
              {tab === t.id && (
                <motion.span
                  layoutId="glass-tab-pill"
                  className="glass-tab-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <span className="glass-tab-inner">
                {t.icon}
                {tr(t.label)}
                {t.id === "cart" && cart.length > 0 && (
                  <span className="glass-tab-count">{cart.length}</span>
                )}
              </span>
            </button>
          ))}
        </nav>

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 14, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -10, filter: "blur(6px)" }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {tab === "home" && (
              <>
                <div className="glass-stats">
                  <StatsCard
                    title={tr("In your cart")}
                    value={loadingCart ? "…" : cart.length}
                    note={cart.length ? tr("services selected") : tr("add a service")}
                    icon={<BagIcon />}
                    tone="teal"
                  />
                  <StatsCard
                    title={tr("Cart total")}
                    value={loadingCart ? "…" : formatPrice(totalBdt - discountBdt, "USD")}
                    note={discountBdt > 0 ? `USD, ${BUMP.pct}% ${tr("fist-bump discount applied")}` : tr("USD, before discounts")}
                    icon={<CoinIcon />}
                    tone="amber"
                  />
                  <StatsCard
                    title={tr("Awaiting request")}
                    value={loadingCart ? "…" : awaiting}
                    note={awaiting ? tr("ready to send") : tr("nothing pending")}
                    icon={<ClockIcon />}
                    tone="violet"
                  />
                  <StatsCard
                    title={tr("Contacted")}
                    value={loadingCart ? "…" : contacted}
                    note={tr("reply within 24h")}
                    icon={<ChatIcon />}
                    tone="emerald"
                  />
                </div>
                <div className="dash-grid">
                  {cartCard}
                  <div className="glass-card dash-card glass-next">
                    <div className="dash-card-label">
                      <span className="svc-step-n">→</span> {tr("Next step")}
                    </div>
                    <p className="dash-hint">
                      {cart.length
                        ? tr("Your plans are in the cart. Tell Nahiyan your goal and timeline; he replies personally, usually within 24 hours.")
                        : tr("Pick a service to get started. Everything you add lands here.")}
                    </p>
                    {cart.length ? (
                      <button className="btn solid" onClick={() => setTab("request")} data-cursor="Go">
                        <span>{tr("Write your request →")}</span>
                      </button>
                    ) : (
                      <a className="btn solid" href="/#services" data-cursor="Browse">
                        <span>{tr("Browse services →")}</span>
                      </a>
                    )}
                  </div>
                </div>
              </>
            )}
            {tab === "cart" && <div className="glass-single">{cartCard}</div>}
            {tab === "request" && <div className="glass-single dash-request">{requestCard}</div>}
            {tab === "account" && <div className="glass-single">{accountCard}</div>}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

/** Fixed, blurred backdrop the glass panels sit on. Drop a photo at
 *  /public/assets/dash-bg.jpg to use it; otherwise soft brand-colour orbs show. */
function GlassScene() {
  return (
    <div className="glass-scene" aria-hidden>
      <div className="glass-photo" />
      <span className="glass-orb o1" />
      <span className="glass-orb o2" />
      <span className="glass-orb o3" />
      <div className="glass-veil" />
    </div>
  );
}
