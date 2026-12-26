"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import { legalDocs, LegalDoc } from "@/content/legal";
import LegalModal from "@/components/ui/LegalModal";
import { isGuest, setGuest } from "@/lib/guest";
import { signInWithGoogle } from "@/lib/oauth";
import { useI18n } from "@/lib/i18n";
import PixelField from "@/components/ui/PixelField";

type Pick = {
  key: string;
  label: string;
  teaser: string;
  img: string;
  /** Opens this service in the #services accordion (same-page). */
  serviceId?: string;
  /** Or navigates to this route instead. */
  href?: string;
};

// "What do you need help with?" — each pick shows a real screenshot of the work.
const PICKS: Pick[] = [
  {
    key: "websites",
    label: "Websites",
    teaser: "High-converting sites, built to rank.",
    img: "/assets/site_acousticbakery.jpg",
    serviceId: "portfolio_website",
  },
  {
    key: "cv",
    label: "CV",
    teaser: "ATS-ready, recruiter-approved.",
    img: "/assets/gate_cv.jpg",
    serviceId: "cv_writing",
  },
  {
    key: "automation",
    label: "Automation",
    teaser: "Self-hosted systems that run themselves.",
    img: "/assets/gate_automation.jpg",
    href: "/courses/automation/",
  },
  {
    key: "documentation",
    label: "Documentation",
    teaser: "SOPs and documents that get a yes.",
    img: "/assets/site_fawtara.jpg",
    serviceId: "sop_writing",
  },
  {
    key: "counseling",
    label: "Counseling",
    teaser: "A free study-abroad & career plan.",
    img: "/assets/gate_counseling.jpg",
    serviceId: "free_counseling",
  },
];

type GateWindow = Window & { lenis?: { stop: () => void; start: () => void } };

// First time at this card? Greet them as new. Remembered per browser, fixed per page load.
const MET = "gate:met";
let greeted: string | undefined;
function greetOnce(): string {
  if (greeted) return greeted;
  greeted = "Welcome";
  try {
    if (localStorage.getItem(MET)) greeted = "Welcome back";
    localStorage.setItem(MET, "1");
  } catch {
    /* ignore */
  }
  return greeted;
}

/**
 * First thing a signed-out visitor sees on the home page: a "What do you need
 * help with?" picker that previews real work, links each pick to its service,
 * and keeps sign-in at the end for when they want to go through with one.
 *
 * `<html data-gate>` tells the Guide to hold his greeting until we are done.
 */
export default function WelcomeGate() {
  const { user, loading } = useAuth();
  const { t } = useI18n();
  const pathname = usePathname();
  const [phase, setPhase] = useState<"pending" | "open" | "done">("pending");
  const [greeting, setGreeting] = useState("Welcome");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [openDoc, setOpenDoc] = useState<LegalDoc | null>(null);

  const finish = useCallback(() => {
    setPhase("done");
    document.documentElement.removeAttribute("data-gate");
    window.dispatchEvent(new Event("gate:done"));
  }, []);

  // Only the home page, only signed-out visitors who have not chosen guest yet.
  useEffect(() => {
    if (phase !== "pending") return;
    if (pathname !== "/" || isGuest()) return finish();
    document.documentElement.setAttribute("data-gate", "1");
    if (loading) return;
    if (user) finish();
    else {
      setGreeting(greetOnce());
      setPhase("open");
    }
  }, [phase, pathname, loading, user, finish]);

  // Freeze the page behind the gate.
  useEffect(() => {
    if (phase !== "open") return;
    const lenis = (window as GateWindow).lenis;
    document.documentElement.style.overflow = "hidden";
    lenis?.stop();
    return () => {
      document.documentElement.style.overflow = "";
      lenis?.start();
    };
  }, [phase]);

  if (phase !== "open") return null;

  // Pick a service: drop the gate, then open that service (or route to it).
  const choose = (p: Pick) => {
    setGuest(true);
    finish();
    if (p.href) {
      window.location.href = p.href;
      return;
    }
    if (p.serviceId) {
      const id = p.serviceId;
      requestAnimationFrame(() =>
        window.dispatchEvent(new CustomEvent("services:open", { detail: { id } }))
      );
    }
  };

  const asGuest = () => {
    setGuest(true);
    finish();
  };

  const google = async () => {
    setBusy(true);
    setErr(null);
    const e = await signInWithGoogle();
    if (e) {
      setErr(e);
      setBusy(false);
    }
  };

  return (
    <div className="gate" role="dialog" aria-modal="true" aria-label="What do you need help with?" data-lenis-prevent>
      <PixelField className="gate-fx" />
      <div className="gate-card2">
        <div className="eyebrow gate-eyebrow">{t(greeting)}</div>
        <h2 className="gate-title">
          {t("What do you")} <em>{t("need help with?")}</em>
        </h2>
        <p className="gate-sub2">
          {t("Pick one to see real work, then sign in whenever you want to go through with it.")}
        </p>

        <div className="gate-picks">
          {PICKS.map((p) => (
            <button
              key={p.key}
              className="gate-pick"
              onClick={() => choose(p)}
              data-cursor="View"
              aria-label={`${t(p.label)}: ${t(p.teaser)}`}
            >
              <span className="gate-pick-shot">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.img} alt={`${p.label} work preview`} loading="eager" />
                <span className="gate-pick-view" aria-hidden>
                  {t("View")} ↗
                </span>
              </span>
              <span className="gate-pick-meta">
                <b>{t(p.label)}</b>
                <small>{t(p.teaser)}</small>
              </span>
            </button>
          ))}
        </div>

        <div className="gate-foot">
          <div className="gate-foot-actions">
            <button className="oauth-btn lc-btn" onClick={google} disabled={busy} data-cursor="Google">
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
                <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z" />
                <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9H1.4v3.1C3.4 21.3 7.4 24 12 24z" />
                <path fill="#FBBC05" d="M5.4 14.4c-.2-.7-.4-1.4-.4-2.4s.2-1.7.4-2.4V6.5H1.4C.5 8.2 0 10 0 12s.5 3.8 1.4 5.5l4-3.1z" />
                <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.5 1.8l3.4-3.4C17.9 1.2 15.2 0 12 0 7.4 0 3.4 2.7 1.4 6.5l4 3.1C6.3 6.8 8.9 4.8 12 4.8z" />
              </svg>
              {busy ? t("Redirecting…") : t("Continue with Google")}
            </button>
            <a href="/login/" className="oauth-btn lc-btn gate-email" data-cursor="Email">
              {t("Email sign-in →")}
            </a>
            <button className="oauth-btn lc-btn gate-skip" onClick={asGuest} data-cursor="Skip">
              {t("Just browsing")}
            </button>
          </div>
          <p className="login-cta-consent gate-consent">
            {t("By signing in, you agree to our")}{" "}
            <button className="consent-link" onClick={() => setOpenDoc(legalDocs.terms)} data-cursor="View">
              {t("Terms of Service")}
            </button>{" "}
            &amp;{" "}
            <button className="consent-link" onClick={() => setOpenDoc(legalDocs.privacy)} data-cursor="View">
              {t("Privacy Policy")}
            </button>
            .
          </p>
          {err && <p className="form-status err">{err}</p>}
        </div>
      </div>
      <LegalModal doc={openDoc} onClose={() => setOpenDoc(null)} />
    </div>
  );
}
