import { createHash } from "node:crypto";
import { BOARDS, CATEGORIES, SOURCE_NAMES } from "./categories.mjs";

const CACHE_KEY = "cache:jobs:v1";
const CACHE_TTL_MS = 20 * 60 * 1000;
const FETCH_TIMEOUT_MS = 6000;
const USER_AGENT = "Mozilla/5.0 (compatible; Scrapy/2.0; +https://scrapyy.netlify.app/)";
const DEFAULT_CATEGORY = "Operations & Admin";

const KEYWORDS = {
  "Software Engineering": [
    "software", "software engineer", "software developer", "developer", "programmer", "full stack", "full-stack",
    "frontend", "front end", "backend", "back end", "web developer", "mobile developer", "ios developer",
    "android developer", "devops", "site reliability", "sre", "platform engineer", "cloud engineer",
    "security engineer", "qa engineer", "test engineer", "automation engineer", "solutions architect",
    "software architect", "technical lead", "tech lead", "engineering manager", "react", "react native",
    "node.js", "nodejs", "python developer", "java developer", "golang", "rust developer", "ruby on rails",
    "django", "spring boot", ".net", "c#", "typescript", "javascript", "angular", "vue", "next.js",
    "wordpress developer", "shopify developer", "salesforce developer", "drupal", "kotlin", "swift",
    "flutter", "unity developer", "game developer", "embedded", "firmware", "network engineer",
    "systems engineer", "database administrator", "database engineer", "data center technician", "scrum",
    "backend engineer", "frontend engineer", "full stack engineer", "software development engineer",
    "mobile engineer", "api engineer", "integration engineer", "implementation engineer", "devops engineer",
    "infrastructure engineer", "release engineer", "build engineer", "application engineer",
    "computer vision engineer", "nlp engineer", "deep learning engineer", "softwareentwickler", "entwickler",
    "programmierer", "informatiker", "webentwickler", "app-entwickler"
  ],
  "Data & Analytics": [
    "data analyst", "data scientist", "data science", "data engineer", "analytics", "analytics engineer",
    "business intelligence", "bi analyst", "bi developer", "power bi", "tableau", "looker", "machine learning",
    "ml engineer", "ai engineer", "artificial intelligence", "data architect", "data specialist", "data manager",
    "data governance", "data quality", "statistician", "statistics", "quantitative", "business analyst",
    "etl", "big data", "data warehouse", "reporting analyst", "research analyst", "data analyst", "datenanalyst",
    "datenwissenschaftler", "daten"
  ],
  Design: [
    "designer", "product design", "product designer", "ui/ux", "ui ux", "ui design", "ux design",
    "user experience", "user interface", "ux researcher", "ux research", "interaction design", "visual design",
    "graphic design", "motion design", "motion designer", "brand design", "web design", "web designer",
    "illustrator", "illustration", "creative director", "art director", "user researcher", "design system",
    "design lead", "design manager", "design director", "creative technologist", "3d artist", "animator"
  ],
  "Product Management": [
    "product manager", "product owner", "product management", "product lead", "product director",
    "product strategy", "technical product", "principal product", "head of product", "vp product",
    "vp of product", "chief product", "product analyst", "product operations", "group product", "produktmanager"
  ],
  Marketing: [
    "marketing", "growth", "seo", "sem", "content", "copywriter", "copywriting", "social media", "brand",
    "communications", "public relations", "pr manager", "community manager", "email marketing",
    "performance marketing", "demand generation", "digital marketing", "campaign", "advertising", "media buyer",
    "influencer", "affiliate", "creative strategist", "content strategist", "content writer", "editor",
    "editorial", "podcast", "newsletter", "video producer", "lifecycle marketing", "product marketing",
    "marketing manager", "marketing director", "head of marketing", "growth manager", "growth marketing",
    "social media manager", "community lead", "partnership marketing", "writer", "technical writer",
    "redakteur", "redakteurin", "online redakteur"
  ],
  Sales: [
    "sales", "account executive", "business development", "bdr", "sdr", "sales development", "sales representative",
    "sales engineer", "solutions engineer", "solutions consultant", "revenue", "partnerships", "partner manager",
    "channel manager", "commercial", "business development manager", "territory", "quota", "deal desk",
    "sales operations", "sales ops", "account manager", "account management", "customer success manager",
    "enterprise sales", "inside sales", "head of sales", "sales director", "sales manager", "vertrieb",
    "verkauf", "vertriebsmitarbeiter", "außendienst"
  ],
  "Customer Support": [
    "customer support", "customer service", "customer success", "support", "help desk", "helpdesk",
    "call center", "contact center", "client support", "client services", "technical support", "support engineer",
    "support specialist", "support representative", "support agent", "support associate", "customer care",
    "customer experience", "customer operations", "onboarding specialist", "implementation specialist",
    "success manager", "chat support", "customer support specialist", "customer service representative",
    "kundenservice", "kundendienst", "kundenbetreuung", "kundenberater"
  ],
  "Finance & Accounting": [
    "accountant", "accounting", "finance", "financial", "bookkeeper", "bookkeeping", "controller", "cfo",
    "chief financial", "auditor", "audit", "tax", "payroll", "accounts payable", "accounts receivable",
    "ap clerk", "ar clerk", "billing", "treasury", "credit analyst", "financial analyst", "financial planning",
    "fp&a", "investment", "banking", "mortgage", "underwriting", "payment operations", "revenue accountant",
    "cost accountant", "finance manager", "finance director", "finance operations", "collections",
    "buchhalter", "buchhaltung", "finanz", "finanzen", "steuer", "rechnungswesen", "controlling",
    "finanzbuchhaltung", "forderungsmanagement"
  ],
  "Human Resources": [
    "human resources", "hr", "recruiter", "recruiting", "recruitment", "talent acquisition", "talent partner",
    "people operations", "people partner", "people manager", "hr generalist", "hr coordinator", "hr manager",
    "hr business partner", "hrbp", "compensation", "benefits", "learning and development", "employee relations",
    "talent management", "chief people", "head of people", "workforce", "staffing consultant", "talent lead",
    "people lead", "personalreferent", "personalwesen", "personalabteilung"
  ],
  "Operations & Admin": [
    "operations", "operational", "ops", "administrative", "admin", "office manager", "executive assistant",
    "virtual assistant", "receptionist", "logistics", "supply chain", "warehouse", "inventory", "procurement",
    "purchasing", "facilities", "project manager", "program manager", "coordinator", "business operations",
    "revenue operations", "revops", "chief of staff", "data entry", "service delivery", "dispatch", "fleet",
    "distribution", "back office", "strategy", "consultant", "continuous improvement", "lean", "six sigma",
    "delivery manager", "compliance", "risk", "legal", "paralegal", "attorney", "counsel", "quality assurance",
    "quality manager", "sustainability", "environmental", "project coordinator", "operations manager",
    "operations associate", "administrative assistant", "office administrator", "business manager",
    "einkauf", "einkäufer", "logistik", "lager", "verwaltung", "assistenz", "sekretariat", "disposition",
    "projektmanager", "qualitätsmanagement", "hse", "nachhaltigkeitsmanager", "nachhaltigkeit"
  ],
  Healthcare: [
    "nurse", "nursing", "rn", "lpn", "cna", "physician", "doctor", "medical", "clinical", "clinician",
    "therapist", "therapy", "physical therapist", "occupational therapist", "speech therapist", "mental health",
    "counselor", "counseling", "psychologist", "psychiatrist", "dentist", "dental", "pharmacist", "pharmacy",
    "healthcare", "health care", "patient", "care coordinator", "caregiver", "home health", "hospice", "midwife",
    "surgeon", "radiology", "sonographer", "phlebotomist", "veterinary", "public health", "health coach",
    "dietitian", "nutritionist", "epidemiologist", "health informatics", "medical coder", "medical billing",
    "telehealth", "population health", "wellness", "chiropractor", "optometrist", "paramedic", "emt",
    "social worker", "case manager", "care manager", "care specialist", "health educator", "clinical research",
    "pflege", "pflegekraft", "krankenpfleger", "krankenschwester", "pflegefachkraft", "arzt", "ärztin",
    "medizinisch", "therapeut", "hebamme", "apotheker"
  ],
  "Skilled Trades": [
    "electrician", "plumber", "plumbing", "hvac", "mechanic", "maintenance technician", "field technician",
    "service technician", "hvac technician", "diesel mechanic", "automotive technician", "carpenter",
    "carpentry", "welder", "welding", "construction", "builder", "masonry", "roofer", "roofing", "painter",
    "painting", "installer", "installation technician", "maintenance", "maintenance manager", "facilities technician",
    "machinist", "cnc", "fabricator", "fabrication", "truck driver", "cdl driver", "delivery driver", "driver",
    "solar installer", "lineman", "pipefitter", "millwright", "boiler", "appliance repair", "locksmith",
    "landscaper", "landscaping", "heavy equipment", "plant operator", "wind turbine", "telecom technician",
    "cable technician", "field service", "field engineer", "electrical technician", "mechanical technician",
    "industrial technician", "mill operator", "machine operator", "production operator", "assembler",
    "elektriker", "mechaniker", "installateur", "schlosser", "schweißer", "handwerk", "monteur", "fahrer",
    "techniker", "anlagenmechaniker", "maurer", "zimmerer", "dachdecker", "konstrukteur", "maschinenbau"
  ]
};

const SOURCE_HINTS = [
  ["full-stack", ["Software Engineering"]],
  ["software dev", ["Software Engineering"]],
  ["programming", ["Software Engineering"]],
  ["devops", ["Software Engineering"]],
  ["sysadmin", ["Software Engineering"]],
  ["backend", ["Software Engineering"]],
  ["back-end", ["Software Engineering"]],
  ["frontend", ["Software Engineering"]],
  ["front-end", ["Software Engineering"]],
  ["software engineering", ["Software Engineering"]],
  ["development", ["Software Engineering"]],
  ["information technology", ["Software Engineering"]],
  ["data science", ["Data & Analytics"]],
  ["data analysis", ["Data & Analytics"]],
  ["data", ["Data & Analytics"]],
  ["analytics", ["Data & Analytics"]],
  ["business intelligence", ["Data & Analytics"]],
  ["design", ["Design"]],
  ["ui/ux", ["Design"]],
  ["ui design", ["Design"]],
  ["ux design", ["Design"]],
  ["ux research", ["Design"]],
  ["product management", ["Product Management"]],
  ["product", ["Product Management"]],
  ["sales and marketing", ["Sales", "Marketing"]],
  ["marketing", ["Marketing"]],
  ["writing", ["Marketing"]],
  ["content", ["Marketing"]],
  ["advertising", ["Marketing"]],
  ["communications", ["Marketing"]],
  ["seo", ["Marketing"]],
  ["social media", ["Marketing"]],
  ["editorial", ["Marketing"]],
  ["business development", ["Sales"]],
  ["sales", ["Sales"]],
  ["account management", ["Sales"]],
  ["customer support", ["Customer Support"]],
  ["customer service", ["Customer Support"]],
  ["customer success", ["Customer Support"]],
  ["customer care", ["Customer Support"]],
  ["support", ["Customer Support"]],
  ["call center", ["Customer Support"]],
  ["finance", ["Finance & Accounting"]],
  ["accounting", ["Finance & Accounting"]],
  ["financial", ["Finance & Accounting"]],
  ["banking", ["Finance & Accounting"]],
  ["bookkeeping", ["Finance & Accounting"]],
  ["human resources", ["Human Resources"]],
  ["recruiting", ["Human Resources"]],
  ["recruitment", ["Human Resources"]],
  ["talent", ["Human Resources"]],
  ["people operations", ["Human Resources"]],
  ["hr", ["Human Resources"]],
  ["management and finance", ["Operations & Admin", "Finance & Accounting"]],
  ["operations", ["Operations & Admin"]],
  ["admin", ["Operations & Admin"]],
  ["administration", ["Operations & Admin"]],
  ["management", ["Operations & Admin"]],
  ["logistics", ["Operations & Admin"]],
  ["supply chain", ["Operations & Admin"]],
  ["legal", ["Operations & Admin"]],
  ["compliance", ["Operations & Admin"]],
  ["project management", ["Operations & Admin"]],
  ["consulting", ["Operations & Admin"]],
  ["strategy", ["Operations & Admin"]],
  ["healthcare", ["Healthcare"]],
  ["health care", ["Healthcare"]],
  ["medical", ["Healthcare"]],
  ["nursing", ["Healthcare"]],
  ["clinical", ["Healthcare"]],
  ["public health", ["Healthcare"]],
  ["mental health", ["Healthcare"]],
  ["skilled trades", ["Skilled Trades"]],
  ["trades", ["Skilled Trades"]],
  ["construction", ["Skilled Trades"]],
  ["maintenance", ["Skilled Trades"]],
  ["repair", ["Skilled Trades"]],
  ["manufacturing", ["Skilled Trades"]],
  ["industrial", ["Skilled Trades"]],
  ["automotive", ["Skilled Trades"]],
  ["transportation", ["Skilled Trades"]],
  ["installation", ["Skilled Trades"]]
];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function compilePhrase(phrase) {
  const body = String(phrase)
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .map((part) => escapeRegex(part).replace(/-/g, "[\\s-]+"))
    .join("[\\s-]+");
  return new RegExp("(?<![a-z0-9])" + body + "s?(?![a-z0-9])", "i");
}

const CATEGORY_RULES = CATEGORIES.map((category) => ({
  category,
  patterns: (KEYWORDS[category] || []).map(compilePhrase)
}));

const HINT_RULES = SOURCE_HINTS.map(([phrase, categories]) => ({
  categories,
  pattern: compilePhrase(phrase)
}));

export function inferCategory({ title = "", primary = "", description = "" } = {}) {
  const TITLE_WEIGHT = 14;
  const PRIMARY_WEIGHT = 4;
  const DESCRIPTION_WEIGHT = 1;
  const HINT_WEIGHT = 6;
  const titleText = String(title).toLowerCase();
  const primaryText = String(primary).toLowerCase();
  const descriptionText = String(description).toLowerCase();
  let best = DEFAULT_CATEGORY;
  let bestScore = 0;

  for (const rule of CATEGORY_RULES) {
    let score = 0;
    for (const pattern of rule.patterns) {
      if (pattern.test(titleText)) score += TITLE_WEIGHT;
      if (pattern.test(primaryText)) score += PRIMARY_WEIGHT;
      if (pattern.test(descriptionText)) score += DESCRIPTION_WEIGHT;
    }
    if (score > bestScore) {
      best = rule.category;
      bestScore = score;
    }
  }

  const hints = new Map();
  for (const rule of HINT_RULES) {
    if (rule.pattern.test(primaryText)) {
      for (const category of rule.categories) {
        hints.set(category, (hints.get(category) || 0) + HINT_WEIGHT);
      }
    }
  }
  for (const category of CATEGORIES) {
    const bonus = hints.get(category) || 0;
    if (!bonus) continue;
    let base = 0;
    const rule = CATEGORY_RULES.find((item) => item.category === category);
    if (rule) {
      for (const pattern of rule.patterns) {
        if (pattern.test(titleText)) base += TITLE_WEIGHT;
        if (pattern.test(primaryText)) base += PRIMARY_WEIGHT;
      }
    }
    const score = base + bonus;
    if (score > bestScore) {
      best = category;
      bestScore = score;
    }
  }

  return bestScore > 0 ? best : DEFAULT_CATEGORY;
}

const ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
  hellip: "…",
  copy: "©",
  reg: "®",
  trade: "™"
};

export function decodeEntities(value) {
  return String(value || "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
    const lower = entity.toLowerCase();
    if (lower.startsWith("#x")) {
      const code = Number.parseInt(lower.slice(2), 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    if (lower.startsWith("#")) {
      const code = Number.parseInt(lower.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return ENTITIES[lower] !== undefined ? ENTITIES[lower] : match;
  });
}

export function stripHtml(value) {
  const decoded = decodeEntities(String(value || ""));
  return decoded
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function truncate(value, max) {
  const text = String(value || "").trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trimEnd() + "…";
}

function clean(value, max = 160) {
  return truncate(String(value || "").replace(/\s+/g, " ").trim(), max);
}

function cleanUrl(value) {
  const raw = decodeEntities(String(value || "").trim());
  if (!raw) return "";
  try {
    const url = new URL(raw);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return url.href;
    }
  } catch (error) {
    return "";
  }
  return "";
}

function toIso(value) {
  if (value === null || value === undefined || value === "") {
    return new Date().toISOString();
  }
  const raw = String(value).trim();
  if (/^\d{9,13}$/.test(raw)) {
    const number = Number(raw);
    const ms = raw.length >= 12 ? number : number * 1000;
    const date = new Date(ms);
    return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
  }
  const normalized = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(raw) ? raw + "Z" : raw;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

function formatJobType(value) {
  const raw = clean(decodeEntities(String(value || "")), 40).toLowerCase().replace(/[_-]+/g, " ");
  if (!raw) return "";
  if (/full[\s-]?time|vollzeit/.test(raw)) return "Full-time";
  if (/part[\s-]?time|teilzeit|minijob|geringfügig/.test(raw)) return "Part-time";
  if (/intern|praktik|werkstudent/.test(raw)) return "Internship";
  if (/contract|befrist|freelance|freiberuf|selbstständig/.test(raw)) return "Contract";
  if (/temporary|temp|zeitarbeit|aushilfe/.test(raw)) return "Temporary";
  if (/ausbildung|apprentice/.test(raw)) return "Apprenticeship";
  if (/freelance/.test(raw)) return "Freelance";
  return "";
}

function germanJobType(values) {
  const joined = (Array.isArray(values) ? values : []).join(" ").toLowerCase();
  if (/vollzeit/.test(joined)) return "Full-time";
  if (/teilzeit|minijob|geringfügig/.test(joined)) return "Part-time";
  if (/praktikum|werkstudent/.test(joined)) return "Internship";
  if (/befristet|freelance|selbstständig/.test(joined)) return "Contract";
  if (/ausbildung/.test(joined)) return "Apprenticeship";
  if (/zeitarbeit|befristet/.test(joined)) return "Temporary";
  return "";
}

function formatSalary(min, max, currency = "USD", period = "annual") {
  const low = Number(min);
  const high = Number(max);
  const hasLow = Number.isFinite(low) && low > 0;
  const hasHigh = Number.isFinite(high) && high > 0;
  if (!hasLow && !hasHigh) return "";
  const symbols = { USD: "$", EUR: "€", GBP: "£", CAD: "CA$", AUD: "A$", CHF: "CHF " };
  const prefix = symbols[String(currency || "USD").toUpperCase()] || String(currency || "").toUpperCase() + " ";
  const fmt = (number) => prefix + Math.round(number).toLocaleString("en-US");
  const range = hasLow && hasHigh ? fmt(low) + " – " + fmt(high) : fmt(hasLow ? low : high);
  const suffix = /year|annual/i.test(String(period)) ? " / year" : /hour/i.test(String(period)) ? " / hour" : /month/i.test(String(period)) ? " / month" : "";
  return range + suffix;
}

function hashId(value) {
  return createHash("sha1").update(String(value)).digest("hex").slice(0, 16);
}

function finalize(job) {
  const title = clean(job.title, 140);
  const company = clean(job.company, 90) || "Unknown company";
  const description = truncate(stripHtml(job.description || ""), 360);
  return {
    id: job.id,
    sourceId: job.sourceId,
    source: SOURCE_NAMES[job.sourceId] || job.source,
    origin: "scraped",
    status: "open",
    title,
    company,
    category: job.category || inferCategory({ title, primary: job.primary || "", description }),
    location: clean(job.location, 90) || "Remote",
    jobType: clean(job.jobType, 30),
    salary: clean(job.salary, 60),
    postedAt: job.postedAt,
    url: job.url || "",
    description,
    remote: Boolean(job.remote)
  };
}

function parseRemotive(data) {
  const jobs = Array.isArray(data && data.jobs) ? data.jobs : [];
  return jobs
    .filter((item) => item && item.title)
    .map((item) => {
      const title = clean(item.title, 140);
      const tags = Array.isArray(item.tags) ? item.tags.join(" ") : "";
      const primary = [item.category, tags].filter(Boolean).join(" ");
      return finalize({
        id: "remotive:" + clean(item.id, 60),
        sourceId: "remotive",
        title,
        company: item.company_name,
        primary,
        category: inferCategory({ title, primary, description: item.description }),
        location: item.candidate_required_location || "Remote",
        jobType: formatJobType(item.job_type),
        salary: item.salary || "",
        postedAt: toIso(item.publication_date),
        url: cleanUrl(item.url),
        description: item.description,
        remote: true
      });
    });
}

function parseArbeitnow(data) {
  const jobs = Array.isArray(data && data.data) ? data.data : [];
  return jobs
    .filter((item) => item && item.title)
    .map((item) => {
      const title = clean(item.title, 140);
      const tags = Array.isArray(item.tags) ? item.tags.join(" ") : "";
      const types = Array.isArray(item.job_types) ? item.job_types : [];
      const primary = [tags, types.join(" ")].filter(Boolean).join(" ");
      const isRemote = item.remote === true || item.remote === "true";
      return finalize({
        id: "arbeitnow:" + clean(item.slug || hashId(item.title + (item.company_name || "")), 120),
        sourceId: "arbeitnow",
        title,
        company: item.company_name,
        primary,
        category: inferCategory({ title, primary, description: item.description }),
        location: [item.location, isRemote ? "Remote" : ""].filter(Boolean).join(", ") || "Not listed",
        jobType: germanJobType(types),
        salary: "",
        postedAt: toIso(item.created_at),
        url: cleanUrl(item.url),
        description: item.description,
        remote: isRemote
      });
    });
}

function parseJobicy(data) {
  const jobs = Array.isArray(data && data.jobs) ? data.jobs : [];
  return jobs
    .filter((item) => item && item.jobTitle)
    .map((item) => {
      const title = clean(item.jobTitle, 140);
      const industries = Array.isArray(item.jobIndustry) ? item.jobIndustry : [];
      const types = Array.isArray(item.jobType) ? item.jobType : [];
      const primary = [industries.join(" "), types.join(" ")].filter(Boolean).join(" ");
      return finalize({
        id: "jobicy:" + clean(item.id, 60),
        sourceId: "jobicy",
        title,
        company: item.companyName,
        primary,
        category: inferCategory({ title, primary, description: item.jobDescription || item.jobExcerpt }),
        location: item.jobGeo || "Remote",
        jobType: formatJobType(types[0] || ""),
        salary: "",
        postedAt: toIso(item.pubDate),
        url: cleanUrl(item.url),
        description: item.jobDescription || item.jobExcerpt,
        remote: true
      });
    });
}

function parseHimalayas(data) {
  const jobs = Array.isArray(data && data.jobs) ? data.jobs : [];
  return jobs
    .filter((item) => item && item.title)
    .map((item) => {
      const title = clean(item.title, 140);
      const parents = Array.isArray(item.parentCategories) ? item.parentCategories : [];
      const categories = Array.isArray(item.categories) ? item.categories.map((value) => String(value).replace(/-/g, " ")) : [];
      const primary = [parents.join(" "), categories.join(" ")].filter(Boolean).join(" ").slice(0, 400);
      const locations = Array.isArray(item.locationRestrictions) ? item.locationRestrictions.join(", ") : "";
      return finalize({
        id: "himalayas:" + clean(item.guid ? hashId(item.guid) : item.companySlug + "-" + title, 90),
        sourceId: "himalayas",
        title,
        company: item.companyName,
        primary,
        category: inferCategory({ title, primary, description: item.description }),
        location: locations || "Remote",
        jobType: formatJobType(item.employmentType),
        salary: formatSalary(item.minSalary, item.maxSalary, item.currency, item.salaryPeriod),
        postedAt: toIso(item.pubDate),
        url: cleanUrl(item.applicationLink || item.guid),
        description: item.description,
        remote: true
      });
    });
}

function rssValue(item, tag) {
  const match = item.match(new RegExp("<" + tag + "(?:\\s[^>]*)?>([\\s\\S]*?)<\\/" + tag + ">", "i"));
  if (!match) return "";
  let value = match[1].trim();
  const cdata = value.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/);
  if (cdata) value = cdata[1];
  return decodeEntities(value).trim();
}

function parseWeWorkRemotely(xml) {
  const items = [...String(xml).matchAll(/<item>([\s\S]*?)<\/item>/gi)].map((match) => match[1]);
  return items
    .map((item) => {
      const rawTitle = rssValue(item, "title");
      if (!rawTitle) return null;
      const splitAt = rawTitle.indexOf(":");
      const company = splitAt > 0 ? rawTitle.slice(0, splitAt).trim() : "";
      const title = splitAt > 0 ? rawTitle.slice(splitAt + 1).trim() : rawTitle;
      const category = rssValue(item, "category");
      const type = rssValue(item, "type");
      const skills = rssValue(item, "skills");
      const region = rssValue(item, "region");
      const primary = [category, skills, type].filter(Boolean).join(" ").replace(/,/g, " ");
      const link = cleanUrl(rssValue(item, "link") || rssValue(item, "guid"));
      const guid = rssValue(item, "guid") || rssValue(item, "link") || rawTitle;
      const rawDescription = rssValue(item, "description");
      return finalize({
        id: "weworkremotely:" + hashId(guid),
        sourceId: "weworkremotely",
        title,
        company: company || "Unknown company",
        primary,
        category: inferCategory({ title, primary, description: rawDescription }),
        location: region || "Remote",
        jobType: formatJobType(type),
        salary: "",
        postedAt: toIso(rssValue(item, "pubDate")),
        url: link,
        description: rawDescription,
        remote: true
      });
    })
    .filter(Boolean);
}

function parseRemoteOk(data) {
  if (!Array.isArray(data)) return [];
  return data
    .filter((item) => item && item.id && item.position && item.company)
    .map((item) => {
      const title = clean(item.position, 140);
      const tags = Array.isArray(item.tags) ? item.tags : [];
      const primary = tags.join(" ");
      const typeTag = tags.find((tag) => /full[\s-]?time|part[\s-]?time|contract|intern/i.test(tag)) || "";
      return finalize({
        id: "remoteok:" + clean(item.id, 60),
        sourceId: "remoteok",
        title,
        company: item.company,
        primary,
        category: inferCategory({ title, primary, description: item.description }),
        location: item.location || "Remote",
        jobType: formatJobType(typeTag),
        salary: formatSalary(item.salary_min, item.salary_max, "USD", "annual"),
        postedAt: toIso(item.epoch || item.date),
        url: cleanUrl(item.url || item.apply_url),
        description: item.description,
        remote: true
      });
    });
}

function parseWorkingNomads(data) {
  if (!Array.isArray(data)) return [];
  return data
    .filter((item) => item && item.title && item.company_name)
    .map((item) => {
      const title = clean(item.title, 140);
      const primary = [item.category_name, item.tags].filter(Boolean).join(" ");
      const tags = String(item.tags || "").toLowerCase();
      let jobType = "";
      if (/full[\s-]?time/.test(tags)) jobType = "Full-time";
      else if (/part[\s-]?time/.test(tags)) jobType = "Part-time";
      else if (/contract|freelance/.test(tags)) jobType = "Contract";
      return finalize({
        id: "workingnomads:" + hashId(item.url || item.title + (item.company_name || "")),
        sourceId: "workingnomads",
        title,
        company: item.company_name,
        primary,
        category: inferCategory({ title, primary, description: item.description }),
        location: item.location || "Remote",
        jobType,
        salary: "",
        postedAt: toIso(item.pub_date),
        url: cleanUrl(item.url),
        description: item.description,
        remote: true
      });
    });
}

const PARSERS = {
  remotive: parseRemotive,
  arbeitnow: parseArbeitnow,
  jobicy: parseJobicy,
  himalayas: parseHimalayas,
  weworkremotely: parseWeWorkRemotely,
  remoteok: parseRemoteOk,
  workingnomads: parseWorkingNomads
};

async function fetchBoard(board) {
  const response = await fetch(board.url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/json, application/rss+xml, application/xml, text/xml, */*"
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
  });
  if (!response.ok) {
    throw new Error(board.name + " replied with " + response.status);
  }
  const text = await response.text();
  const parser = PARSERS[board.id];
  if (!parser) return [];
  const data = board.id === "weworkremotely" ? text : JSON.parse(text);
  return parser(data);
}

function dedupeJobs(jobs) {
  const seen = new Set();
  const unique = [];
  for (const job of jobs) {
    const key = (job.company + "|" + job.title).toLowerCase().replace(/[^a-z0-9|]+/g, " ").replace(/\s+/g, " ").trim();
    if (!key || key === "unknown company|" || seen.has(key)) {
      continue;
    }
    seen.add(key);
    unique.push(job);
  }
  return unique;
}

async function fetchAllBoards() {
  const results = await Promise.allSettled(BOARDS.map(fetchBoard));
  const statuses = [];
  const collected = [];
  results.forEach((result, index) => {
    const board = BOARDS[index];
    if (result.status === "fulfilled") {
      statuses.push({ id: board.id, name: board.name, ok: true, count: result.value.length });
      collected.push(...result.value);
    } else {
      statuses.push({ id: board.id, name: board.name, ok: false, count: 0 });
    }
  });
  const jobs = dedupeJobs(collected).sort((a, b) => new Date(b.postedAt) - new Date(a.postedAt));
  return { jobs, statuses };
}

export async function getScrapedJobs({ store, force = false } = {}) {
  const now = Date.now();
  let cached = null;
  try {
    cached = await store.get(CACHE_KEY);
  } catch (error) {
    cached = null;
  }
  const fresh = cached && Array.isArray(cached.jobs) && now - Number(cached.fetchedAt || 0) < CACHE_TTL_MS;
  if (fresh && !force) {
    return {
      jobs: cached.jobs,
      statuses: Array.isArray(cached.statuses) ? cached.statuses : [],
      fetchedAt: Number(cached.fetchedAt),
      cached: true
    };
  }

  const { jobs, statuses } = await fetchAllBoards();
  if (jobs.length > 0) {
    const snapshot = { fetchedAt: now, jobs, statuses };
    try {
      await store.set(CACHE_KEY, snapshot);
    } catch (error) {
      return { jobs, statuses, fetchedAt: now, cached: false };
    }
    return { jobs, statuses, fetchedAt: now, cached: false };
  }

  if (cached && Array.isArray(cached.jobs) && cached.jobs.length > 0) {
    return {
      jobs: cached.jobs,
      statuses: Array.isArray(cached.statuses) ? cached.statuses : statuses,
      fetchedAt: Number(cached.fetchedAt) || now,
      cached: true
    };
  }

  return { jobs: [], statuses, fetchedAt: now, cached: false };
}

export function companyJobToLead(job) {
  return {
    id: job.id,
    sourceId: "company",
    source: SOURCE_NAMES.company,
    origin: "company",
    status: job.status,
    title: job.title,
    company: job.companyName,
    category: job.category,
    location: job.location || "Remote",
    jobType: job.jobType || "",
    salary: job.salary || "",
    postedAt: job.createdAt,
    url: job.url || "",
    description: truncate(job.description || "", 360),
    remote: /remote|anywhere/i.test(job.location || "")
  };
}

export { CACHE_KEY };
