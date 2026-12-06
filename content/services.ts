// ═══════════════════════════════════════════════════════════════
//  Services — presented as a buyer's journey.
//  Each service walks the visitor through:
//    ① how to do it yourself   ② why work with me   ③ pricing
//  Services sit in two groups: Online Presence (a website plus add-ons priced
//  on top of Website Basic) and Career & Study Abroad.
//  Prices are set in whole US dollars, in tens (usd(30) = $30). They are stored in
//  BDT at BDT_PER_USD to match packages.price_bdt in Supabase; change both together.
//  lib/fx.ts converts to other currencies at the live rate, rounded to tens.
//  Each tier `id` matches a row in the Supabase `packages` table so it
//  can be added to the cart (the `selections` table) from the site.
//  Copy is kept em-dash free, in Nahiyan's own voice.
// ═══════════════════════════════════════════════════════════════

/** The site's fixed taka-to-dollar rate: USD prices are set with it. */
export const BDT_PER_USD = 122.4375;
const usd = (n: number) => Math.round(n * BDT_PER_USD);

export const currencies = {
  BDT: { symbol: "৳", rate: 1 },
  SAR: { symbol: "﷼", rate: 1 / 32.65 },
  USD: { symbol: "$", rate: 1 / 122.4375 },
} as const;

export type CurrencyCode = keyof typeof currencies;

export type IconKey =
  | "cv"
  | "sop"
  | "ielts"
  | "content"
  | "web"
  | "skills"
  | "card"
  | "leads"
  | "seo"
  | "aeo"
  | "geo"
  | "talk";

export interface Tier {
  id: string; // matches packages.id in Supabase
  label: string;
  bdt: number;
}

export interface Service {
  id: string;
  verb: string; // action-led title, e.g. "Craft your CV"
  teaser: string; // one line under the title
  blurb: string; // short intro when expanded
  icon: IconKey;
  featured?: boolean;
  badge?: string;
  cta: string;
  diy: string[]; // "Do it yourself" steps
  why: string[]; // "Why work with me" points
  tiers: Tier[];
  /** Priced as an addition to the group's base (Website Basic). */
  addon?: boolean;
}

export interface ServiceGroup {
  id: "online" | "career";
  title: string;
  kicker: string;
  /** tier the add-ons build on, e.g. Website Basic */
  baseTier?: string;
  items: Service[];
}

const all: Service[] = [
  {
    id: "cv_writing",
    verb: "Craft your CV",
    teaser: "ATS-ready, recruiter-approved, and built around you.",
    blurb:
      "A CV that gets past the filters and onto the desk of a human who wants to meet you.",
    icon: "cv",
    featured: true,
    badge: "MOST POPULAR",
    cta: "Craft my CV",
    diy: [
      "Draft your content in Word or Canva first, then move to LaTeX using Overleaf for clean, consistent formatting.",
      "Upload your CV to an AI tool and ask it to make the wording and structure ATS friendly.",
      "Keep iterating with the AI on keywords and layout until it matches the role you want.",
    ],
    why: [
      "I built 160+ CVs last week alone, so repetition makes me fast and precise.",
      "I also help recruit, so I write CVs catered to the exact job you are targeting.",
      "I use the keywords recruiters look for and the metrics that make you stand out.",
    ],
    tiers: [
      { id: "cv_writing_basic", label: "Basic, 1 Page", bdt: usd(10) },
      { id: "cv_writing_standard", label: "Standard, 2 Pages + Cover Letter", bdt: usd(20) },
      { id: "cv_writing_premium", label: "Premium, Full Package + LinkedIn", bdt: usd(30) },
    ],
  },
  {
    id: "sop_writing",
    verb: "Craft your SOP",
    teaser: "The essay that turns an application into an admission.",
    blurb:
      "A Statement of Purpose that reads like you, and says exactly what the committee needs to hear.",
    icon: "sop",
    cta: "Start my SOP",
    diy: [
      "Brain-dump your goals, your story and why this exact program fits before you write a line.",
      "Use an AI tool to shape it into a clear intro, body and closing, then fact-check every claim yourself.",
      "Read it out loud and cut anything that does not move your story forward.",
    ],
    why: [
      "I know what admissions committees actually respond to, and I write straight to that.",
      "We brainstorm your angle together, so the story is genuinely yours and not a template.",
      "Unlimited revisions on the premium tier means we polish until it lands.",
    ],
    tiers: [
      { id: "sop_writing_draft", label: "Draft, 1 revision", bdt: usd(10) },
      { id: "sop_writing_standard", label: "Standard, 3 revisions", bdt: usd(20) },
      { id: "sop_writing_premium", label: "Premium, Unlimited revisions", bdt: usd(40) },
    ],
  },
  {
    id: "ielts_training",
    verb: "Ace your IELTS",
    teaser: "A focused plan to hit your target band, fast.",
    blurb:
      "Practice built around your weak modules, not a generic syllabus, so every session moves your score.",
    icon: "ielts",
    cta: "Book a free session",
    diy: [
      "Take a free practice test to find your real starting band in each of the four modules.",
      "Drill speaking and listening every day with free resources like the British Council app.",
      "Time every reading and writing task, then review your mistakes honestly.",
    ],
    why: [
      "Your first 3 classes are free, so you feel the improvement before you pay anything.",
      "We build the plan around your weakest modules instead of a one-size syllabus.",
      "Speaking and listening improve quickly with the right coaching, and I focus there first.",
    ],
    tiers: [
      { id: "ielts_training_starter", label: "Starter, 4 sessions", bdt: usd(20) },
      { id: "ielts_training_serious", label: "Serious, 10 sessions", bdt: usd(30) },
      { id: "ielts_training_premium", label: "Premium, 20 sessions + mock tests", bdt: usd(60) },
    ],
  },
  {
    id: "content_strategy",
    verb: "Grow your brand",
    teaser: "Videography, SEO and editing that actually converts.",
    blurb:
      "Content engineered to sell, not just to look good, from the first idea to the posted asset.",
    icon: "content",
    cta: "Grow my brand",
    diy: [
      "Pick one platform and post consistently before you worry about being everywhere.",
      "Hook viewers in the first 3 seconds, then batch-film and edit with free tools like CapCut.",
      "Track what performs and double down on the formats that actually work.",
    ],
    why: [
      "I produced 30+ high-converting UGC campaigns, and one hit a 95% conversion rate.",
      "I pair consumer psychology with real analytics, so content is built to convert.",
      "You get strategy and production in one place, from concept to posted asset.",
    ],
    tiers: [
      { id: "content_strategy_strategy", label: "Strategy, Roadmap only", bdt: usd(30) },
      { id: "content_strategy_production", label: "Production, 4 pieces per month", bdt: usd(60) },
      { id: "content_strategy_full_campaign", label: "Full Campaign, Strategy + Production", bdt: usd(120) },
    ],
  },
  {
    id: "portfolio_website",
    verb: "Build your website",
    teaser: "A fast, modern site that makes opportunities come to you.",
    blurb:
      "A high-conversion site designed and built together, optimized for speed and search from day one.",
    icon: "web",
    cta: "Build my site",
    diy: [
      "Sketch the pages you actually need, then start from a template on Framer, Webflow or Next.js.",
      "Keep it fast: compress your images, use clean fonts, and cut anything that does not earn its place.",
      "Write copy that speaks to one clear audience and points to one clear action.",
    ],
    why: [
      "I build high-conversion frontends and tune them for speed and technical SEO.",
      "Design and development happen together, so nothing gets lost in the handoff.",
      "This very site, and 10+ others in my work, are proof of the standard you get.",
    ],
    tiers: [
      { id: "portfolio_website_basic", label: "Basic, 3 pages", bdt: usd(650) },
      { id: "portfolio_website_standard", label: "Standard, 5 pages + blog", bdt: usd(800) },
      { id: "portfolio_website_premium", label: "Premium, Full site + SEO + unlimited revisions (lifetime service)", bdt: usd(1200) },
    ],
  },
  {
    id: "digital_cards",
    verb: "Design your card",
    teaser: "Share your whole profile with one tap or scan.",
    blurb:
      "A clean NFC and QR setup with a microsite, built to turn a handshake into a saved contact.",
    icon: "card",
    cta: "Get my card",
    diy: [
      "Grab a free QR generator and point it at a simple, single-purpose landing page.",
      "Keep the card to one clear action, like save contact or book a call.",
      "Test it on a real phone before you print or share anything.",
    ],
    why: [
      "You get a polished NFC and QR profile with a microsite, not just a bare link.",
      "It is built to convert a first meeting into a saved contact or a booking.",
      "Built-in analytics show you who is actually engaging with your card.",
    ],
    tiers: [
      { id: "digital_cards_basic", label: "Basic, QR Card", bdt: usd(10) },
      { id: "digital_cards_standard", label: "Standard, NFC + Microsite", bdt: usd(20) },
      { id: "digital_cards_premium", label: "Premium, Full Profile + Analytics", bdt: usd(30) },
    ],
  },
  {
    id: "partnership_outreach",
    verb: "Generate your leads",
    teaser: "AI-powered outreach that fills your pipeline with intent.",
    blurb:
      "Targeted, personalized outreach at scale, so you spend your time talking to the right people.",
    icon: "leads",
    cta: "Generate leads",
    diy: [
      "Define your ideal customer clearly before you send a single message.",
      "Use tools like Clay and Apollo to build a targeted list, then personalize the first line.",
      "Follow up consistently, because most replies come after the second or third touch.",
    ],
    why: [
      "I engineer inbound lead-scoring systems and scaled lead capture by 90% at Global Pathways.",
      "Leads are targeted to your niche and geography, so you reach the right people.",
      "Outreach is personalized at scale, never spray and pray.",
    ],
    tiers: [
      { id: "partnership_outreach_startup", label: "Startup, 50 leads", bdt: usd(40) },
      { id: "partnership_outreach_growth", label: "Growth, 150 leads", bdt: usd(100) },
      { id: "partnership_outreach_enterprise", label: "Enterprise, 500+ leads", bdt: usd(250) },
    ],
  },
];

// ── New Online Presence add-ons ──────────────────────────────────
// PRICES TO CONFIRM: SEO, AEO and GEO are new. Their tier ids also need rows in
// Supabase `packages` (supabase/services-online-presence.sql) before they can go in a cart.
const extra: Service[] = [
  {
    id: "seo",
    verb: "SEO",
    teaser: "Rank on Google for the searches your customers already make.",
    blurb:
      "Technical and on-page SEO, so search engines can find, understand and rank every page you have.",
    icon: "seo",
    cta: "Rank my site",
    diy: [
      "Set up Google Search Console and submit your sitemap so Google can see every page.",
      "Give each page one main keyword and use it in the title, the first heading and the URL.",
      "Fix slow pages and broken links first, because speed and crawlability come before more content.",
    ],
    why: [
      "Every site I build is tuned for speed and technical SEO from day one.",
      "I handle the technical side and the copy together, so pages rank and convert.",
      "You get a clear report of what changed and what to do next.",
    ],
    tiers: [{ id: "seo_setup", label: "Setup, technical + on-page SEO", bdt: usd(150) }],
  },
  {
    id: "aeo",
    verb: "AEO",
    teaser: "Be the answer in featured snippets, voice search and AI summaries.",
    blurb:
      "Answer Engine Optimization shapes your content so search engines can lift your answer straight onto the results page.",
    icon: "aeo",
    cta: "Make me the answer",
    diy: [
      "List the real questions customers ask you and answer each one in two or three plain sentences.",
      "Add FAQ structured data so search engines know exactly where your answers are.",
      "Lead with the direct answer, then the detail, on every page that targets a question.",
    ],
    why: [
      "I write answer-first copy and add the structured data that goes with it.",
      "Your FAQ becomes a source for snippets, voice assistants and AI summaries.",
      "This site's own guide answers visitors straight from its page content, built the same way.",
    ],
    tiers: [{ id: "aeo_setup", label: "Setup, FAQ content + structured data", bdt: usd(100) }],
  },
  {
    id: "geo",
    verb: "GEO",
    teaser: "Get mentioned when people ask ChatGPT, Gemini or Perplexity.",
    blurb:
      "Generative Engine Optimization makes your brand easy for AI assistants to find, trust and quote.",
    icon: "geo",
    cta: "Get me cited",
    diy: [
      "Ask ChatGPT, Gemini and Perplexity about your niche and note which brands and sources they cite.",
      "Publish clear, factual pages with your name, location, prices and proof, and keep them consistent everywhere.",
      "Get listed on the directories, review sites and articles those AI tools already trust.",
    ],
    why: [
      "I structure your site with schema and clean facts that AI crawlers can read.",
      "It builds on the same work as SEO and AEO, so one effort covers search and AI answers.",
      "I check what AI assistants say about you and adjust from there.",
    ],
    tiers: [{ id: "geo_setup", label: "Setup, AI-ready content + schema", bdt: usd(150) }],
  },
  {
    id: "free_counseling",
    verb: "Free counseling",
    teaser: "A free one-on-one session to plan your study abroad or career move.",
    blurb:
      "Tell me where you want to go and I will tell you honestly what it takes: country, course, budget and timeline.",
    icon: "talk",
    badge: "FREE",
    cta: "Book a free session",
    diy: [
      "Shortlist two or three countries and check their visa rules and tuition on official sites.",
      "Compare each course's entry requirements with your grades and English score.",
      "Write down your budget and target intake, so every decision has a deadline.",
    ],
    why: [
      "I am a British Council certified UK education counselor.",
      "You get an honest plan for your profile, with no obligation to buy anything.",
      "If you need a CV, SOP or IELTS prep after, you will know exactly which one and why.",
    ],
    tiers: [{ id: "free_counseling_session", label: "One-on-one session, study abroad or career plan", bdt: 0 }],
  },
];

const byId = (id: string) => {
  const s = [...all, ...extra].find((x) => x.id === id);
  if (!s) throw new Error(`Unknown service ${id}`);
  return s;
};

export const serviceGroups: ServiceGroup[] = [
  {
    id: "online",
    title: "Online Presence",
    kicker: "Start with a website, then add what your business needs.",
    baseTier: "portfolio_website_basic",
    items: [
      { ...byId("portfolio_website"), verb: "Website" },
      { ...byId("seo"), addon: true },
      { ...byId("aeo"), addon: true },
      { ...byId("geo"), addon: true },
      {
        ...byId("digital_cards"),
        id: "business_card",
        verb: "Business Card",
        teaser: "Tap-to-save cards for you and your team, linked to your site.",
        blurb:
          "NFC and QR cards with a microsite that sends every new contact to your website or booking page.",
        addon: true,
      },
      { ...byId("partnership_outreach"), verb: "Lead Generation", addon: true },
      { ...byId("content_strategy"), verb: "Grow Your Brand", addon: true },
    ],
  },
  {
    id: "career",
    title: "Career and Study Abroad",
    kicker: "Everything you need to apply with confidence.",
    items: [
      byId("free_counseling"),
      byId("cv_writing"),
      byId("sop_writing"),
      byId("ielts_training"),
      byId("digital_cards"),
    ],
  },
];

/** Every service on the page, in order (Business Card shares the card tiers). */
export const services: Service[] = serviceGroups.flatMap((g) => g.items);

/** Price of a tier id, in BDT. */
export const tierBdt = (id: string) =>
  services.flatMap((s) => s.tiers).find((t) => t.id === id)?.bdt ?? 0;

export const testimonials = [
  {
    quote:
      "My SOP was completely transformed. Nahiyan understood exactly what the admission committee wanted. Got into my first-choice university in the UK.",
    name: "Alifa Z.",
    role: "BA, University of Greenwich",
  },
  {
    quote: "The CV he built me landed me that promotion. It was on the money.",
    name: "Arif H.",
    role: "Software Engineer, Dhaka",
  },
  {
    quote:
      "The IELTS prep was focused and no-nonsense. Hit my target band of 7.5 on the first attempt. Couldn't have done it without your help!",
    name: "Fatima A.",
    role: "Medical Professional, Riyadh",
  },
  {
    quote:
      "Multiple revisions until my CV stood out. Got me an interview at my dream company!",
    name: "Jabid",
    role: "Student, Jeddah",
  },
];

/** Whole amounts, no cents (dashboard totals and Temu's answers). Zero reads "Free". */
export function formatPrice(bdt: number, code: CurrencyCode): string {
  if (bdt <= 0) return "Free";
  const { symbol, rate } = currencies[code];
  return `${symbol}${Math.round(bdt * rate).toLocaleString("en-US")}`;
}

export function minTier(tiers: Tier[]): number {
  return Math.min(...tiers.map((t) => t.bdt));
}
