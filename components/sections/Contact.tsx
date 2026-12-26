"use client";

import { useState } from "react";
import { site } from "@/content/site";
import { useI18n } from "@/lib/i18n";
import { Reveal, RevealText } from "@/components/ui/Reveal";
import Magnetic from "@/components/ui/Magnetic";

type Status = { type: "idle" | "ok" | "err" | "loading"; msg: string };

export default function Contact() {
  const { t } = useI18n();
  const [status, setStatus] = useState<Status>({ type: "idle", msg: "" });

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setStatus({ type: "loading", msg: t("Sending…") });
    try {
      const res = await fetch(site.formspreeEndpoint, {
        method: "POST",
        body: data,
        headers: { Accept: "application/json" },
      });
      if (res.ok) {
        setStatus({ type: "ok", msg: t("Thanks, I’ll get back to you within 24 hours.") });
        form.reset();
      } else {
        setStatus({ type: "err", msg: t("Something went wrong. Please email me directly.") });
      }
    } catch {
      setStatus({ type: "err", msg: t("Network error. Please email me directly.") });
    }
  }

  return (
    <section className="section" id="contact">
      <div className="container">
        <div className="eyebrow" style={{ marginBottom: 18 }}>
          {t("Contact")}
        </div>
        <h2 className="sec-title">
          <RevealText text={t("Ready to")} as="span" />{" "}
          <em>
            <RevealText text={t("get started?")} as="span" delay={0.08} />
          </em>
        </h2>

        <div className="contact-grid">
          <Reveal>
            <p className="contact-lead">
              {t(
                "Have a project, a brand to grow, or an application to nail? Tell me what you’re working on, the first consultation is always free."
              )}
            </p>
            <div className="contact-list">
              <div className="contact-row">
                <span className="k">{t("Email")}</span>
                <a href={`mailto:${site.email}`} data-cursor="Copy">
                  {site.email}
                </a>
              </div>
              <div className="contact-row">
                <span className="k">{t("Phone")}</span>
                <a href={`tel:${site.phone}`}>{site.phone}</a>
              </div>
              <div className="contact-row">
                <span className="k">{t("Saudi Arabia")}</span>
                <a href={`tel:${site.phoneSA}`} dir="ltr">{site.phoneSA}</a>
              </div>
              <div className="contact-row">
                <span className="k">{t("Location")}</span>
                <span>{t(site.location)}</span>
              </div>
              {site.socials.map((s) => (
                <div className="contact-row" key={s.href}>
                  <span className="k">{s.label}</span>
                  <a href={s.href} target="_blank" rel="noopener noreferrer">
                    {s.handle} ↗
                  </a>
                </div>
              ))}
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <form onSubmit={onSubmit}>
              <div className="field">
                <label htmlFor="name">{t("Your name")}</label>
                <input id="name" name="name" required placeholder={t("Jane Doe")} />
              </div>
              <div className="field">
                <label htmlFor="email">{t("Email")}</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  placeholder="jane@email.com"
                />
              </div>
              <div className="field">
                <label htmlFor="subject">{t("What do you need?")}</label>
                <input
                  id="subject"
                  name="subject"
                  placeholder={t("UGC campaign, website, CV, SOP…")}
                />
              </div>
              <div className="field">
                <label htmlFor="message">{t("Message")}</label>
                <textarea
                  id="message"
                  name="message"
                  required
                  placeholder={t("Tell me a bit about your project…")}
                />
              </div>
              <Magnetic>
                <button
                  type="submit"
                  className="btn solid"
                  disabled={status.type === "loading"}
                  data-cursor="Send"
                >
                  <span>
                    {status.type === "loading" ? t("Sending…") : t("Send message →")}
                  </span>
                </button>
              </Magnetic>
              <p
                className={`form-status ${
                  status.type === "ok" ? "ok" : status.type === "err" ? "err" : ""
                }`}
              >
                {status.msg}
              </p>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
