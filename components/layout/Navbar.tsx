"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { site } from "@/content/site";
import { courses } from "@/content/courses";
import { cn } from "@/lib/utils";
import Magnetic from "@/components/ui/Magnetic";
import ThemeToggle from "@/components/ui/ThemeToggle";
import AuthModal from "@/components/ui/AuthModal";
import { useAuth } from "@/components/providers/AuthProvider";
import { useI18n } from "@/lib/i18n";
import { cartCount, readPending } from "@/lib/cart";
import { resolvePending } from "@/lib/dashboard";
import { requestFistBump } from "@/lib/perks";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [acctOpen, setAcctOpen] = useState(false);
  const [cart, setCart] = useState(0);
  const { session, user, loading, signOut } = useAuth();
  const { t, locale, toggle: toggleLocale } = useI18n();

  // A short, friendly label + initial for the signed-in chip.
  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email ||
    "";
  const firstName = displayName.split(/[\s@]/)[0] || "Account";
  const initial = (displayName.trim()[0] || "•").toUpperCase();

  // On the homepage the nav anchors scroll in-page (via Lenis); on any other
  // route (e.g. /dashboard/) they need a leading "/" so they navigate home
  // and then jump to the section, instead of doing nothing.
  const pathname = usePathname();
  const onHome = pathname === "/";
  const toHref = (hash: string) => (hash.startsWith("/") ? hash : onHome ? hash : `/${hash}`);

  useEffect(() => {
    let last = 0;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      setHidden(y > 300 && y > last && !open);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [open]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  // Let any part of the site open the auth modal (e.g. "add to cart" while logged out).
  useEffect(() => {
    const openAuth = () => setAuthOpen(true);
    window.addEventListener("auth:open", openAuth);
    return () => window.removeEventListener("auth:open", openAuth);
  }, []);

  // Close the account dropdown on outside click / Escape.
  useEffect(() => {
    if (!acctOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest(".nav-account-wrap")) setAcctOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setAcctOpen(false);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [acctOpen]);

  // Keep the cart badge in sync with the visitor's saved selections. Re-runs
  // whenever the session changes (login/logout) and on any cart:changed event.
  useEffect(() => {
    const refresh = () => cartCount(session).then(setCart);
    (async () => {
      // Plans picked before signing in: move them into the account on whatever page they land.
      if (session && readPending().length) {
        try {
          if ((await resolvePending(session.user.id)) > 0) {
            window.dispatchEvent(new Event("cart:changed"));
            requestFistBump();
          }
        } catch {
          /* the dashboard retries */
        }
      }
      refresh();
    })();
    window.addEventListener("cart:changed", refresh);
    return () => window.removeEventListener("cart:changed", refresh);
  }, [session]);

  return (
    <>
      <header className={cn("nav", scrolled && "scrolled", hidden && "hidden")}>
        <a href={onHome ? "#home" : "/"} className="nav-logo" data-cursor="Top">
          {t(site.shortName)}
          <span>.</span>
        </a>

        <div className="nav-right">
          <a
            href={site.cv}
            target="_blank"
            rel="noopener noreferrer"
            className="nav-cv"
            data-cursor="Open"
          >
            CV <span aria-hidden>↓</span>
          </a>
          <nav className="nav-links">
            {site.nav.map((item) => (
              <Magnetic key={item.href} strength={0.25}>
                <a href={toHref(item.href)}>{t(item.label)}</a>
              </Magnetic>
            ))}
            <div className="nav-dd">
              <a href="/courses/" className="nav-dd-label" data-cursor="Open">
                {t("Courses")}
                <span className="nav-dd-caret" aria-hidden>▾</span>
              </a>
              <div className="nav-dd-menu" role="menu">
                {courses.map((c) => (
                  <a key={c.slug} href={`/courses/${c.slug}/`} role="menuitem">
                    <b>{c.label}</b>
                    <small>{c.blurb}</small>
                  </a>
                ))}
                <a href="/courses/" className="nav-dd-all" role="menuitem">
                  All courses →
                </a>
              </div>
            </div>
            {user ? (
              <div className="nav-account-wrap">
                <button
                  className={cn("nav-account", acctOpen && "open")}
                  onClick={() => setAcctOpen((v) => !v)}
                  aria-haspopup="menu"
                  aria-expanded={acctOpen}
                  data-cursor="Account"
                  title={firstName}
                >
                  <span className="nav-account-dot">{initial}</span>
                  <span className="nav-account-name">{firstName}</span>
                  <span className={cn("nav-account-caret", acctOpen && "up")} aria-hidden>
                    ▾
                  </span>
                </button>
                <AnimatePresence>
                  {acctOpen && (
                    <motion.div
                      className="nav-account-menu"
                      role="menu"
                      initial={{ opacity: 0, y: -8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8, scale: 0.98 }}
                      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <div className="nav-account-head">
                        {t("Signed in as")}
                        <strong>{user.email}</strong>
                      </div>
                      <a href="/dashboard/" role="menuitem" onClick={() => setAcctOpen(false)}>
                        {t("Your dashboard")}
                      </a>
                      <button
                        type="button"
                        role="menuitem"
                        className="nav-account-signout"
                        onClick={() => {
                          setAcctOpen(false);
                          signOut();
                        }}
                        data-cursor="Out"
                      >
                        {t("Sign out")}
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : loading ? null : (
              <button
                className="nav-cta"
                onClick={() => setAuthOpen(true)}
                data-cursor="Join"
              >
                <span>{t("Create account")}</span>
              </button>
            )}
          </nav>

          <button
            className="nav-lang"
            onClick={toggleLocale}
            data-cursor="Lang"
            aria-label={locale === "ar" ? "Switch to English" : "التبديل إلى العربية"}
            title={locale === "ar" ? "English" : "العربية"}
          >
            {locale === "ar" ? "EN" : "ع"}
          </button>

          <a
            href="/dashboard/"
            className="nav-cart"
            aria-label={cart > 0 ? `Cart, ${cart} items` : "Your dashboard"}
            title="Your cart"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M6 6h15l-1.5 9h-12z" />
              <path d="M6 6L5 3H2" />
              <circle cx="9" cy="20" r="1.4" />
              <circle cx="18" cy="20" r="1.4" />
            </svg>
            {cart > 0 && <span className="nav-cart-count">{cart}</span>}
          </a>

          <ThemeToggle />

          <button
            className={cn("nav-toggle", open && "open")}
            onClick={() => setOpen((v) => !v)}
            aria-label="Menu"
            aria-expanded={open}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            className="mobile-menu"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            {site.nav.map((item, i) => (
              <a key={item.href} href={toHref(item.href)} onClick={() => setOpen(false)}>
                <span>0{i + 1}</span>
                {t(item.label)}
              </a>
            ))}
            <a href="/courses/" onClick={() => setOpen(false)}>
              <span>0{site.nav.length + 1}</span>
              {t("Courses")}
            </a>
            {courses.map((c) => (
              <a
                key={c.slug}
                href={`/courses/${c.slug}/`}
                onClick={() => setOpen(false)}
                className="mobile-sub"
              >
                <span>↳</span>
                {c.label}
              </a>
            ))}
            {user ? (
              <>
                <a
                  href="/dashboard/"
                  onClick={() => setOpen(false)}
                  style={{ color: "var(--accent)" }}
                >
                  <span>→</span>
                  {t("Your dashboard")}
                </a>
                <a
                  href="#signout"
                  onClick={(e) => {
                    e.preventDefault();
                    setOpen(false);
                    signOut();
                  }}
                >
                  <span>⎋</span>
                  {t("Sign out")}
                </a>
              </>
            ) : loading ? null : (
              <a
                href={toHref("#account")}
                onClick={() => {
                  setOpen(false);
                  setAuthOpen(true);
                }}
                style={{ color: "var(--accent)" }}
              >
                <span>→</span>
                {t("Create account")}
              </a>
            )}
            <button
              className="mobile-lang"
              onClick={() => {
                setOpen(false);
                toggleLocale();
              }}
            >
              <span>🌐</span>
              {locale === "ar" ? "English" : "العربية"}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </>
  );
}
