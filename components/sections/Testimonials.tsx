"use client";

import { testimonials } from "@/content/services";
import { Reveal, RevealText } from "@/components/ui/Reveal";
import { useI18n } from "@/lib/i18n";

function initials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function Testimonials() {
  const { t: tr } = useI18n();
  return (
    <section className="section" id="testimonials" style={{ background: "var(--bg-2)" }}>
      <div className="container">
        <div className="eyebrow" style={{ marginBottom: 18 }}>
          {tr("Social Proof")}
        </div>
        <h2 className="sec-title">
          <RevealText text={tr("What clients")} as="span" />{" "}
          <em>
            <RevealText text={tr("say.")} as="span" delay={0.08} />
          </em>
        </h2>

        <div className="testi-grid">
          {testimonials.map((item, i) => (
            <Reveal key={item.name} delay={(i % 4) * 0.06}>
              <figure className="testi">
                <div className="stars">★★★★★</div>
                <blockquote>
                  <p>“{tr(item.quote)}”</p>
                </blockquote>
                <figcaption className="who">
                  <span className="avatar">{initials(item.name)}</span>
                  <span>
                    <span className="name">{item.name}</span>
                    <br />
                    <span className="role">{tr(item.role)}</span>
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
