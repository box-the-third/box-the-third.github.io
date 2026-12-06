-- ──────────────────────────────────────────────
-- Whole-dollar pricing (Dec 2026): every tier is a USD price in tens,
-- stored in BDT at the site's 122.4375 rate. Matches content/services.ts.
-- Also adds the Free counseling session. Safe to run more than once.
-- ──────────────────────────────────────────────
update public.packages p set price_bdt = v.bdt
from (values
  ('cv_writing_basic', 1224),
  ('cv_writing_standard', 2449),
  ('cv_writing_premium', 3673),
  ('sop_writing_draft', 1224),
  ('sop_writing_standard', 2449),
  ('sop_writing_premium', 4898),
  ('ielts_training_starter', 2449),
  ('ielts_training_serious', 3673),
  ('ielts_training_premium', 7346),
  ('content_strategy_strategy', 3673),
  ('content_strategy_production', 7346),
  ('content_strategy_full_campaign', 14692),
  ('portfolio_website_basic', 79584),
  ('portfolio_website_standard', 97950),
  ('portfolio_website_premium', 146925),
  ('digital_cards_basic', 1224),
  ('digital_cards_standard', 2449),
  ('digital_cards_premium', 3673),
  ('partnership_outreach_startup', 4898),
  ('partnership_outreach_growth', 12244),
  ('partnership_outreach_enterprise', 30609),
  ('seo_setup', 18366),
  ('aeo_setup', 12244),
  ('geo_setup', 18366)
) as v(id, bdt)
where p.id = v.id;

insert into public.packages (id, service_key, service_name, tier_key, tier_label, price_bdt, cta_label, sort_order) values
  ('free_counseling_session', 'free_counseling', 'Free Counseling', 'session', 'One-on-one session, study abroad or career plan', 0, 'Book a Free Session', 0)
on conflict (id) do update set
  service_key  = excluded.service_key,
  service_name = excluded.service_name,
  tier_key     = excluded.tier_key,
  tier_label   = excluded.tier_label,
  price_bdt    = excluded.price_bdt,
  cta_label    = excluded.cta_label,
  sort_order   = excluded.sort_order;
