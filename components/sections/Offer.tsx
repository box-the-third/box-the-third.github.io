"use client";

import { useState } from "react";
import { Reveal } from "@/components/ui/Reveal";
import Magnetic from "@/components/ui/Magnetic";
import BookingModal from "@/components/ui/BookingModal";
import { useAuth } from "@/components/providers/AuthProvider";
import { useI18n } from "@/lib/i18n";

export default function Offer() {
  const { t } = useI18n();
  const [booking, setBooking] = useState(false);
  const { user, loading } = useAuth();
  const showRegister = !loading && !user; // signed-in visitors never see "Register"
  return (
    <section className="section offer-section" id="offer">
      <div className="container">
        <Reveal>
          <div className="offer">
            <div className="offer-glow" aria-hidden />

            <div className="offer-body">
              <h2 className="offer-title offer-title-one">
                {t("Book your")} <em>{t("FREE IELTS")}</em>{" "}
                {t("session in 5 minutes and get a personalized plan")}
              </h2>
              <p className="offer-line">{t("First 3 classes are completely free.")}</p>

              <div className="offer-cta">
                {showRegister && (
                  <Magnetic>
                    <a href="/login/" className="btn solid" data-cursor="Register">
                      <span>{t("Register free →")}</span>
                    </a>
                  </Magnetic>
                )}
                <Magnetic>
                  <button type="button" className={showRegister ? "btn" : "btn solid"} data-cursor="Book" onClick={() => setBooking(true)}>
                    <span>{t("Book a session")}</span>
                  </button>
                </Magnetic>
              </div>

              <div className="offer-points">
                <span>{t("✓ No card required")}</span>
                <span>{t("✓ 1-on-1 coaching")}</span>
                <span>{t("✓ Opt out anytime")}</span>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
      <BookingModal open={booking} onClose={() => setBooking(false)} />
    </section>
  );
}
