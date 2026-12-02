import type { CollabType, Level, Role, StageType, Verdict } from "./types";

export const ORG_DOMAIN = "algonet.ir";

export const ROLE_LABEL: Record<Role, string> = {
  ceo: "مدیرعامل",
  hr: "ارزیاب منابع انسانی",
  psych: "ارزیاب روان‌شناختی",
  lead: "سرپرست تیم",
  tech: "سرپرست فنی",
};

export const STAGE_LABEL: Record<StageType, string> = {
  tech: "مصاحبه فنی",
  hr: "مصاحبه منابع انسانی",
  psych: "ارزیابی روان‌شناختی",
  lead: "مصاحبه سرپرست تیم",
  ceo: "مصاحبه مدیرعامل",
};

export const STAGE_SHORT: Record<StageType, string> = {
  tech: "فنی",
  hr: "منابع انسانی",
  psych: "روان‌شناختی",
  lead: "سرپرست تیم",
  ceo: "مدیرعامل",
};

/** Stage colour token (CSS variable) — fixed across every page (spec 13.2). */
export const STAGE_COLOR: Record<StageType, string> = {
  tech: "var(--stage-tech)",
  psych: "var(--stage-psych)",
  hr: "var(--stage-hr)",
  lead: "var(--stage-lead)",
  ceo: "var(--stage-ceo)",
};

export const STAGE_ROLE: Record<StageType, Role> = {
  tech: "tech",
  hr: "hr",
  psych: "psych",
  lead: "lead",
  ceo: "ceo",
};

/** HR and technical stages may have several evaluators (spec 4.1). */
export const MULTI_ASSIGNEE: Record<StageType, boolean> = { tech: true, hr: true, psych: false, lead: false, ceo: false };

export const LEVELS: { id: Level; fa: string; en: string }[] = [
  { id: "intern", fa: "کارآموز", en: "Intern" },
  { id: "junior", fa: "جونیور", en: "Junior" },
  { id: "junior+", fa: "جونیور پلاس", en: "Junior+" },
  { id: "mid", fa: "مید", en: "Mid" },
  { id: "mid+", fa: "مید پلاس", en: "Mid+" },
  { id: "senior", fa: "سینیور", en: "Senior" },
  { id: "senior+", fa: "سینیور پلاس", en: "Senior+" },
  { id: "lead", fa: "لید", en: "Lead" },
];
export const levelIndex = (l: Level) => LEVELS.findIndex((x) => x.id === l);
export const levelFa = (l: Level | "all") => (l === "all" ? "همه سطوح" : (LEVELS.find((x) => x.id === l)?.fa ?? l));
export const levelEn = (l: Level) => LEVELS.find((x) => x.id === l)?.en ?? l;

export const COLLAB: Record<CollabType, string> = {
  full: "تمام‌وقت",
  part: "پاره‌وقت",
  remote: "دورکاری",
  hybrid: "ترکیبی",
  contract: "قراردادی",
  internship: "کارآموزی",
};

export const DEGREES = ["دیپلم", "کاردانی", "کارشناسی", "کارشناسی ارشد", "دکتری"];

export const VERDICT_LABEL: Record<StageType, Partial<Record<Verdict, string>>> = {
  tech: { approve: "تأیید", training: "نیاز به آموزش", reject: "رد" },
  hr: { approve: "پذیرش الزامات همکاری", more: "نیاز به توضیح بیشتر", reject: "عدم پذیرش الزامات" },
  psych: { approve: "مناسب با این موقعیت", reject: "نامناسب با این موقعیت" },
  lead: { approve: "تأیید", more: "نیاز به بررسی بیشتر", reject: "رد" },
  ceo: { approve: "تأیید", more: "نیاز به بررسی بیشتر", reject: "رد" },
};

export const verdictTone = (v?: Verdict): "success" | "warning" | "danger" | "neutral" =>
  v === "approve" ? "success" : v === "reject" ? "danger" : v ? "warning" : "neutral";

/** Technical score thresholds (spec 8.1 / 14.4 default: 70 and 40). */
export const TECH_THRESHOLDS = { approve: 70, training: 40 };
export function techVerdictFor(score: number): Verdict {
  if (score >= TECH_THRESHOLDS.approve) return "approve";
  if (score >= TECH_THRESHOLDS.training) return "training";
  return "reject";
}

export const FORM_SECTIONS = ["دانش تخصصی", "مهارت تخصصی", "ابزارها و نرم‌افزارهای کاربردی", "شایستگی‌های رفتاری"];

export const HR_TOPICS = [
  "چارچوب کلی همکاری، حضور و نظم کاری",
  "پوشش، آراستگی و رفتار حرفه‌ای",
  "محرمانگی اطلاعات و صیانت از داده‌ها و مستندات",
  "استفاده مسئولانه از اموال، تجهیزات و دسترسی‌ها",
  "فرهنگ همکاری، احترام متقابل و تعامل حرفه‌ای",
  "استفاده از تلفن همراه، شبکه‌های اجتماعی و ابزارهای ارتباطی",
  "پرهیز از تعارض منافع و رفتارهای غیرحرفه‌ای",
  "رعایت مقررات عمومی راهنمای کارکنان",
];

/** «ظاهر و آراستگی» moved to HR topic 2 (minor proposal 12). */
export const PSYCH_TESTS = ["آزمون شخصیت", "آزمون هوش هیجانی", "آزمون رغبت‌شناسی"];

export const PROBATION_AXES: { title: string; weight: number }[] = [
  { title: "یادگیری و تطبیق‌پذیری", weight: 10 },
  { title: "مسئولیت‌پذیری و پیگیری", weight: 12 },
  { title: "نظم، حضور و تعهد کاری", weight: 10 },
  { title: "تعامل، همکاری تیمی و ارتباط حرفه‌ای", weight: 12 },
  { title: "پذیرش بازخورد و اصلاح‌پذیری", weight: 10 },
  { title: "رعایت محرمانگی، امنیت اطلاعات و الزامات شرکت", weight: 15 },
  { title: "انطباق با شرح شغل و سطح مورد انتظار", weight: 15 },
  { title: "کیفیت انجام وظایف اولیه و کنترل‌شده", weight: 16 },
];
export const SCORE_LABELS = ["ضعیف", "نیازمند بهبود", "قابل قبول", "خوب", "عالی"];
export const PROBATION_THRESHOLDS = { continue: 75, extend: 60 };
export const REC_LABEL = {
  continue: "تأیید ادامه همکاری",
  extend: "تمدید دوره استقرار",
  end: "عدم تأیید ادامه همکاری",
} as const;
export function probationTotal(scores: (number | undefined)[]): number {
  return Math.round(PROBATION_AXES.reduce((s, a, i) => s + (a.weight * (scores[i] ?? 0)) / 5, 0));
}
export function probationSuggestion(total: number): keyof typeof REC_LABEL {
  if (total >= PROBATION_THRESHOLDS.continue) return "continue";
  if (total >= PROBATION_THRESHOLDS.extend) return "extend";
  return "end";
}

export const STAGE_TEMPLATES: { name: string; stages: StageType[] }[] = [
  { name: "فنی + منابع انسانی", stages: ["tech", "hr", "ceo"] },
  { name: "فنی + روان‌شناختی + منابع انسانی", stages: ["tech", "psych", "hr", "ceo"] },
  { name: "مسیر کامل", stages: ["hr", "psych", "tech", "lead", "ceo"] },
  { name: "مسیر کوتاه", stages: ["tech", "ceo"] },
];

export const CANDIDATE_STATUS = {
  pending: "در جریان",
  accepted: "پذیرفته‌شده",
  rejected: "رد شده",
} as const;

export const EMPLOYEE_STATUS = {
  probation: "در دوره استقرار",
  active: "فعال",
  ended: "پایان همکاری",
} as const;
