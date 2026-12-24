"use client";

import { courses } from "@/content/courses";
import { useI18n } from "@/lib/i18n";

export default function CoursesIndex() {
  const { t } = useI18n();
  return (
    <section className="section" id="courses" style={{ paddingTop: 128 }}>
      <div className="container">
        <div className="eyebrow" style={{ marginBottom: 18 }}>
          {t("Courses")}
        </div>
        <h1 className="sec-title">
          {t("Build it")} <em>{t("yourself.")}</em>
        </h1>
        <p className="sec-sub" style={{ marginTop: 18 }}>
          {t(
            "Hands-on tutorials for the automations and systems I use — the real build, including the traps that cost an hour each. More on the way."
          )}
        </p>

        <div className="course-grid">
          {courses.map((c) => (
            <a key={c.slug} href={`/courses/${c.slug}/`} className="course-card" data-cursor="Open">
              <span className="course-tag">{t(c.tag)}</span>
              <h3 className="course-title">{t(c.title)}</h3>
              <p className="course-blurb">{t(c.blurb)}</p>
              <div className="course-foot">
                <span className="course-meta">{t(c.meta)}</span>
                <span className="course-go" aria-hidden>
                  {t("Start")} →
                </span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
