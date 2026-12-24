"use client";

import { site } from "@/content/site";
import { useI18n } from "@/lib/i18n";
import Magnetic from "@/components/ui/Magnetic";
import { RevealText } from "@/components/ui/Reveal";

export default function Footer() {
  const { t } = useI18n();
  const year = new Date().getFullYear();
  return (
    <footer className="footer" id="contact-footer">
      <div className="container">
        <div className="eyebrow" style={{ marginBottom: 24 }}>
          {t("Let’s build")}
        </div>
        <div className="footer-cta">
          <a href="#contact" data-cursor="Say hi">
            <RevealText text={t("Let’s work")} as="span" /> <br />
            <RevealText text={t("together.")} as="span" delay={0.1} />
          </a>
        </div>

        <div className="footer-bottom">
          <div className="footer-socials">
            {site.socials.map((s) => (
              <Magnetic key={s.href} strength={0.2}>
                <a href={s.href} target="_blank" rel="noopener noreferrer">
                  {s.label} ↗
                </a>
              </Magnetic>
            ))}
            <a href={`mailto:${site.email}`}>{t("Email")} ↗</a>
          </div>

          <div className="footer-meta">
            <a href="#home" className="to-top" data-cursor="Top">
              ↑ {t("Back to top")}
            </a>
            <div style={{ marginTop: 12 }}>
              © {year} {site.name}
              <br />
              {t(site.location)}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
