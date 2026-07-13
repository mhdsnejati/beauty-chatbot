import { supabase } from "@/integrations/supabase/client";

export type AnalysisMetricKey =
  | "acne"
  | "wrinkles"
  | "redness"
  | "pigmentation"
  | "hydration"
  | "oiliness"
  | "pores"
  | "sensitivity"
  | "darkCircles";

export type AnalysisResult = {
  id: string;
  createdAt: string;
  skinType: "Dry" | "Oily" | "Combination" | "Normal" | "Sensitive";
  estimatedAge: number;
  confidence: number;
  metrics: Record<AnalysisMetricKey, number>;
  recommendations: string[];
  source: "vision" | "demo";
};

export type IngredientFinding = {
  name: string;
  summary: string;
  tags: string[];
  level: "positive" | "caution" | "avoid";
};

export type IngredientReport = {
  id: string;
  createdAt: string;
  query: string;
  productName?: string;
  findings: IngredientFinding[];
  summary: string;
};

export type ReminderPreferences = {
  morning: string;
  evening: string;
  water: boolean;
  sunscreen: boolean;
  treatment: boolean;
};

export type RoutinePlan = {
  id: string;
  createdAt: string;
  profile: Record<string, string | string[]>;
  period: "morning" | "evening";
  steps: Array<{ name: string; product: string; timing: string; detail: string; usage: string }>;
};

export type UserProfile = {
  id: string;
  email: string;
  displayName: string;
  skinType: string;
  age: string;
  climate: string;
  budget: string;
  allergies: string;
  concerns: string[];
  primaryGoal: string;
  createdAt: string;
  updatedAt: string;
};

export type FavoriteItem = {
  id: string;
  type: "product" | "routine" | "report";
  label: string;
  note: string;
  createdAt: string;
};

const LOCAL_KEYS = {
  analyses: "aura:analyses",
  reports: "aura:ingredient-reports",
  routines: "aura:routines",
  reminders: "aura:reminders",
  profile: "aura:profile",
  favorites: "aura:favorites",
} as const;

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "") as T) ?? fallback;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T) {
  if (typeof window !== "undefined") localStorage.setItem(key, JSON.stringify(value));
}

export function makeRecordId(prefix: string) {
  return `${prefix}_${crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
}

export function getLocalAnalyses() {
  return safeRead<AnalysisResult[]>(LOCAL_KEYS.analyses, []);
}

export function saveLocalAnalysis(result: AnalysisResult) {
  const next = [result, ...getLocalAnalyses()].slice(0, 24);
  safeWrite(LOCAL_KEYS.analyses, next);
  return next;
}

export function getLocalReports() {
  return safeRead<IngredientReport[]>(LOCAL_KEYS.reports, []);
}

export function saveLocalReport(report: IngredientReport) {
  const next = [report, ...getLocalReports()].slice(0, 30);
  safeWrite(LOCAL_KEYS.reports, next);
  return next;
}

export function getLocalRoutines() {
  return safeRead<RoutinePlan[]>(LOCAL_KEYS.routines, []);
}

export function saveLocalRoutine(plan: RoutinePlan) {
  const next = [plan, ...getLocalRoutines()].slice(0, 18);
  safeWrite(LOCAL_KEYS.routines, next);
  return next;
}

export function getReminderPreferences(): ReminderPreferences {
  return safeRead<ReminderPreferences>(LOCAL_KEYS.reminders, {
    morning: "08:00",
    evening: "21:00",
    water: true,
    sunscreen: true,
    treatment: true,
  });
}

export function saveReminderPreferences(preferences: ReminderPreferences) {
  safeWrite(LOCAL_KEYS.reminders, preferences);
}

export function getLocalProfile(defaultEmail = ""): UserProfile {
  return safeRead<UserProfile | null>(LOCAL_KEYS.profile, null) ?? {
    id: "local-user",
    email: defaultEmail,
    displayName: defaultEmail ? defaultEmail.split("@")[0] : "Beauty explorer",
    skinType: "Combination",
    age: "25",
    climate: "Temperate",
    budget: "Balanced",
    allergies: "",
    concerns: ["Pigmentation"],
    primaryGoal: "Barrier support",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function saveLocalProfile(profile: UserProfile) {
  safeWrite(LOCAL_KEYS.profile, profile);
  return profile;
}

export function getFavoriteItems() {
  return safeRead<FavoriteItem[]>(LOCAL_KEYS.favorites, []);
}

export function toggleFavorite(item: FavoriteItem) {
  const existing = getFavoriteItems();
  const next = existing.some((entry) => entry.id === item.id && entry.type === item.type)
    ? existing.filter((entry) => !(entry.id === item.id && entry.type === item.type))
    : [item, ...existing].slice(0, 24);
  safeWrite(LOCAL_KEYS.favorites, next);
  return next;
}

export async function mirrorProfileToCloud(profile: UserProfile) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  await supabase.from("profiles").upsert({
    id: data.user.id,
    display_name: profile.displayName || data.user.email || "Beauty explorer",
    updated_at: new Date().toISOString(),
  });
}

/**
 * Local persistence keeps the demo useful before Supabase is configured. Once a
 * signed-in account and migration are present, this mirrors history to the user's RLS-scoped rows.
 */
export async function mirrorAnalysisToCloud(result: AnalysisResult) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  await supabase.from("skin_analyses").insert({
    user_id: data.user.id,
    payload: result as never,
  });
}

export async function mirrorReportToCloud(report: IngredientReport) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  await supabase.from("ingredient_reports").insert({
    user_id: data.user.id,
    payload: report as never,
  });
}

export async function mirrorRoutineToCloud(plan: RoutinePlan) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  await supabase.from("routine_plans").insert({ user_id: data.user.id, payload: plan as never });
}
