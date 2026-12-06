-- ──────────────────────────────────────────────
-- Online Presence add-ons: SEO, AEO, GEO
-- New tiers shown in Services (content/services.ts). The cart
-- (selections.package_id) needs a matching row here.
-- Prices in BDT at the site's 122.4375 rate: $150 / $100 / $150.
-- Safe to run more than once.
-- ──────────────────────────────────────────────
insert into public.packages (id, service_key, service_name, tier_key, tier_label, price_bdt, cta_label, sort_order) values
  ('seo_setup', 'seo', 'SEO', 'setup', 'Setup, technical + on-page SEO',        18366, 'Rank My Site',       25),
  ('aeo_setup', 'aeo', 'AEO', 'setup', 'Setup, FAQ content + structured data',  12244, 'Make Me the Answer', 26),
  ('geo_setup', 'geo', 'GEO', 'setup', 'Setup, AI-ready content + schema',      18366, 'Get Me Cited',       27)
on conflict (id) do update set
  service_key  = excluded.service_key,
  service_name = excluded.service_name,
  tier_key     = excluded.tier_key,
  tier_label   = excluded.tier_label,
  price_bdt    = excluded.price_bdt,
  cta_label    = excluded.cta_label,
  sort_order   = excluded.sort_order;
