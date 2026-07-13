import {
  BarChart3,
  Bot,
  CalendarClock,
  Droplets,
  FlaskConical,
  Gauge,
  HeartPulse,
  LineChart,
  Mail,
  ScanFace,
  ShieldCheck,
  Sparkles,
  WandSparkles,
  BookOpen,
} from "lucide-react";

export type SkinMetric = {
  label: string;
  value: number;
  description: string;
};

export type IngredientProfile = {
  name: string;
  categories: string[];
  note: string;
};

export type RoutineStep = {
  step: string;
  product: string;
  rationale: string;
  timing: string;
};

export const NAV_ITEMS = [
  { to: "/", label: "Home" },
  { to: "/analysis", label: "Skin Analysis" },
  { to: "/ingredients", label: "Ingredients" },
  { to: "/routine", label: "Routine" },
  { to: "/chat", label: "AI Chat" },
  { to: "/knowledge", label: "Knowledge" },
  { to: "/contact", label: "Contact" },
  { to: "/dashboard", label: "Dashboard" },
] as const;

export const FEATURE_CARDS = [
  {
    icon: ScanFace,
    title: "Skin Analysis",
    label: "Photo Upload",
    to: "/analysis",
    body: "Upload a facial image and view educational skin metrics with confidence scores.",
  },
  {
    icon: FlaskConical,
    title: "Ingredient Checker",
    label: "Cosmetic Safety",
    to: "/ingredients",
    body: "Paste ingredient lists to flag comedogenic, pregnancy-sensitive, dry-skin and oily-skin patterns.",
  },
  {
    icon: WandSparkles,
    title: "Routine Generator",
    label: "Personalized Plan",
    to: "/routine",
    body: "Create a morning or evening routine by skin type, concern and treatment goal.",
  },
  {
    icon: Bot,
    title: "AI Chat Assistant",
    label: "Always Available",
    to: "/chat",
    body: "Ask natural skincare questions with OpenAI support when a key exists and a local fallback otherwise.",
  },
  {
    icon: BarChart3,
    title: "Dashboard",
    label: "Progress Tracking",
    to: "/dashboard",
    body: "Review recent analyses, saved routines, ingredient reports, charts and personalized insights.",
  },
  {
    icon: BookOpen,
    title: "Knowledge Center",
    label: "Beauty Education",
    to: "/knowledge",
    body: "Explore ingredient literacy, skin science, routine logic, and beauty myths with a practical lens.",
  },
  {
    icon: Mail,
    title: "Contact",
    label: "Support",
    to: "/contact",
    body: "Get in touch with feedback, support requests, or collaboration opportunities for the platform.",
  },
];

export const DEFAULT_ANALYSIS: SkinMetric[] = [
  { label: "Acne score", value: 28, description: "Low to moderate visible congestion risk." },
  { label: "Wrinkles", value: 18, description: "Minimal fine-line signal in the uploaded image." },
  { label: "Pigmentation", value: 34, description: "Mild uneven tone pattern detected." },
  { label: "Redness", value: 22, description: "Low irritation signal with localized sensitivity." },
  {
    label: "Hydration",
    value: 71,
    description: "Healthy water balance with room for barrier support.",
  },
  { label: "Oiliness", value: 46, description: "Balanced to combination sebum profile." },
  { label: "Pores", value: 39, description: "Moderate pore visibility around the T-zone." },
  { label: "Confidence", value: 87, description: "High confidence educational assessment." },
];

export const INGREDIENT_LIBRARY: IngredientProfile[] = [
  {
    name: "niacinamide",
    categories: ["safe", "oily", "pores"],
    note: "Barrier-supportive and useful for oil balance and tone.",
  },
  {
    name: "hyaluronic acid",
    categories: ["safe", "dry"],
    note: "Humectant hydration for most skin types.",
  },
  {
    name: "glycerin",
    categories: ["safe", "dry"],
    note: "Classic humectant that supports barrier comfort.",
  },
  {
    name: "ceramide",
    categories: ["safe", "dry"],
    note: "Barrier lipid helpful for dryness and sensitivity.",
  },
  {
    name: "squalane",
    categories: ["safe", "dry"],
    note: "Lightweight emollient with low clogging tendency.",
  },
  {
    name: "zinc pca",
    categories: ["safe", "oily"],
    note: "Can support oil control in leave-on products.",
  },
  {
    name: "salicylic acid",
    categories: ["oily", "avoid-dry", "pregnancy"],
    note: "Useful for clogged pores; avoid high-dose leave-ons during pregnancy.",
  },
  {
    name: "retinol",
    categories: ["avoid", "pregnancy"],
    note: "Evidence-backed for aging and acne, but avoid during pregnancy and introduce slowly.",
  },
  {
    name: "retinal",
    categories: ["avoid", "pregnancy"],
    note: "Retinoid family ingredient; avoid during pregnancy.",
  },
  {
    name: "tretinoin",
    categories: ["avoid", "pregnancy"],
    note: "Prescription retinoid; medical guidance required.",
  },
  {
    name: "hydroquinone",
    categories: ["avoid", "pregnancy"],
    note: "Pigmentation active that needs clinician guidance and is avoided during pregnancy.",
  },
  {
    name: "fragrance",
    categories: ["avoid"],
    note: "Common irritation trigger for reactive skin.",
  },
  {
    name: "parfum",
    categories: ["avoid"],
    note: "Fragrance labeling term and possible sensitivity trigger.",
  },
  {
    name: "coconut oil",
    categories: ["comedogenic", "dry"],
    note: "Rich emollient but often too clogging for acne-prone skin.",
  },
  {
    name: "isopropyl myristate",
    categories: ["comedogenic"],
    note: "High comedogenic potential in many references.",
  },
  {
    name: "lanolin",
    categories: ["comedogenic", "avoid"],
    note: "Can be helpful for dryness but may irritate or clog for some users.",
  },
  {
    name: "alcohol denat",
    categories: ["avoid-dry"],
    note: "Can feel elegant but may be drying in high amounts.",
  },
  {
    name: "azelaic acid",
    categories: ["safe", "oily", "pregnancy-friendly"],
    note: "Often used for redness, acne and tone; generally pregnancy-compatible.",
  },
  {
    name: "panthenol",
    categories: ["safe", "dry"],
    note: "Soothing humectant and barrier supporter.",
  },
  {
    name: "centella asiatica",
    categories: ["safe", "dry"],
    note: "Soothing botanical often used for redness-prone skin.",
  },
];

export const ROUTINE_STEPS: Record<string, RoutineStep[]> = {
  morning: [
    {
      step: "Cleanser",
      product: "Low-pH gentle gel or cream cleanser",
      rationale: "Removes overnight oil without stripping the barrier.",
      timing: "30 seconds",
    },
    {
      step: "Toner",
      product: "Hydrating essence with glycerin or panthenol",
      rationale: "Adds water-binding support before actives.",
      timing: "Optional",
    },
    {
      step: "Serum",
      product: "Niacinamide or vitamin C antioxidant serum",
      rationale: "Supports tone, oil balance and environmental defense.",
      timing: "1 minute",
    },
    {
      step: "Moisturizer",
      product: "Ceramide lotion or gel-cream",
      rationale: "Seals hydration and protects barrier lipids.",
      timing: "Daily",
    },
    {
      step: "Sunscreen",
      product: "Broad-spectrum SPF 30 or higher",
      rationale: "The most important daily step for pigmentation, aging and sensitivity.",
      timing: "Two finger lengths",
    },
    {
      step: "Weekly treatment",
      product: "Clay mask for oily skin or hydrating mask for dry skin",
      rationale: "Adds targeted care without overloading the daily routine.",
      timing: "1 time weekly",
    },
  ],
  evening: [
    {
      step: "Cleanser",
      product: "Gentle cleanser, double cleanse if wearing sunscreen or makeup",
      rationale: "Removes sunscreen and pollutants before repair steps.",
      timing: "60 seconds",
    },
    {
      step: "Toner",
      product: "Alcohol-free calming toner",
      rationale: "Prepares skin and reduces tightness after cleansing.",
      timing: "Optional",
    },
    {
      step: "Serum",
      product: "Retinoid, azelaic acid or barrier serum based on tolerance",
      rationale: "Targets acne, texture, tone or barrier repair overnight.",
      timing: "Start 2-3 nights weekly",
    },
    {
      step: "Moisturizer",
      product: "Barrier cream with ceramides, cholesterol or squalane",
      rationale: "Buffers actives and supports overnight recovery.",
      timing: "Daily",
    },
    {
      step: "Sunscreen",
      product: "Not used at night",
      rationale: "Reserve SPF for morning; focus on recovery in the evening.",
      timing: "Skip",
    },
    {
      step: "Weekly treatment",
      product: "AHA/BHA exfoliant or recovery mask",
      rationale: "Improves texture when used conservatively and not with retinoids the same night.",
      timing: "1 time weekly",
    },
  ],
};

export const DASHBOARD_STATS = [
  { label: "Recent analyses", value: "12", detail: "+3 this month", icon: ScanFace },
  { label: "Average confidence", value: "89%", detail: "stable", icon: Gauge },
  { label: "Saved routines", value: "5", detail: "2 favorites", icon: CalendarClock },
  { label: "Ingredient reports", value: "18", detail: "6 flagged", icon: FlaskConical },
];

export const PROGRESS_SERIES = [
  { week: "W1", hydration: 58, redness: 42, acne: 48 },
  { week: "W2", hydration: 62, redness: 38, acne: 44 },
  { week: "W3", hydration: 67, redness: 32, acne: 39 },
  { week: "W4", hydration: 71, redness: 27, acne: 34 },
  { week: "W5", hydration: 76, redness: 24, acne: 29 },
  { week: "W6", hydration: 79, redness: 21, acne: 26 },
];

export const RECENT_ANALYSES = [
  {
    date: "Jul 13",
    skinType: "Combination",
    confidence: 91,
    note: "Hydration improved, redness lower around cheeks.",
  },
  {
    date: "Jul 09",
    skinType: "Combination",
    confidence: 88,
    note: "Oiliness increased in T-zone after humid weather.",
  },
  {
    date: "Jul 03",
    skinType: "Normal to dry",
    confidence: 86,
    note: "Barrier looked calm with mild pigmentation signal.",
  },
];

export const INSIGHTS = [
  {
    icon: Droplets,
    title: "Hydration is trending up",
    body: "Your six-week pattern suggests stronger barrier support. Keep moisturizer consistent.",
  },
  {
    icon: ShieldCheck,
    title: "Pregnancy-sensitive checks saved",
    body: "Two reports flagged retinoids and hydroquinone for extra caution.",
  },
  {
    icon: HeartPulse,
    title: "Redness decreased",
    body: "The current routine appears gentler. Avoid stacking acids and retinoids on the same night.",
  },
  {
    icon: LineChart,
    title: "Pore visibility stable",
    body: "Niacinamide and sunscreen consistency are likely helping oil balance.",
  },
];
