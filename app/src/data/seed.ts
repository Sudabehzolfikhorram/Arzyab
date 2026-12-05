import { dayOffset } from "@/lib/fa";
import type {
  AppNotification,
  AssessmentForm,
  Candidate,
  Criterion,
  DataState,
  Employee,
  JobTitle,
  PerformanceReview,
  Position,
  Stage,
  StageType,
  Submission,
  Team,
} from "./types";

export const DATA_VERSION = 4;

const d = (offset: number, h = 10, m = 0) => dayOffset(offset, h, m).getTime();

export const HUBS = ["هاب ۱ حافظ", "هاب ۲ کریم‌خان", "هاب ۳ پیروزی"];

// ───── people ─────
type EmpSeed = Partial<Employee> & Pick<Employee, "id" | "name" | "email" | "jobTitleId" | "level">;

function emp(e: EmpSeed): Employee {
  return {
    nationalId: "0012345678",
    roles: [],
    teamIds: [],
    collab: "full",
    hub: HUBS[0],
    startDate: d(-700),
    status: "active",
    nextReviewDate: d(40),
    reviews: [],
    ...e,
  };
}

function review(
  id: string,
  kind: PerformanceReview["kind"],
  cycle: number,
  reviewerId: string,
  date: number,
  scores: number[],
  rec: PerformanceReview["recommendation"],
  strengths = "پیگیری منظم کارها و ارتباط خوب با تیم.",
  improvements = "مستندسازی دقیق‌تر کارها.",
): PerformanceReview {
  const weights = [10, 12, 10, 12, 10, 15, 15, 16];
  const total = Math.round(scores.reduce((s, v, i) => s + (weights[i] * v) / 5, 0));
  return { id, kind, cycle, reviewerId, date, scores, evidence: scores.map(() => ""), total, recommendation: rec, strengths, improvements, notes: "" };
}

const employees: Employee[] = [
  emp({ id: "u-ceo", name: "آرمان صدری", email: "ceo@algonet.ir", roles: ["ceo"], teamIds: [], jobTitleId: "j-ceo", level: "lead", startDate: d(-2400), nationalId: "0011122233" }),
  emp({ id: "u-hr", name: "محمد محب‌علی", email: "mohebali@algonet.ir", roles: ["hr"], teamIds: ["t-hr"], jobTitleId: "j-hr-rec", level: "senior", startDate: d(-1300), nationalId: "0021234567" }),
  emp({ id: "u-hr2", name: "نرگس امیری", email: "narges@algonet.ir", roles: ["hr", "lead"], teamIds: ["t-hr"], jobTitleId: "j-hr-rec", level: "lead", startDate: d(-1500) }),
  emp({ id: "u-sud", name: "سودابه زلفی خرم", email: "sudabeh@algonet.ir", roles: ["tech"], teamIds: ["t-design"], subgroupId: "sg-ui", jobTitleId: "j-pd", level: "senior", startDate: d(-980), nationalId: "0023456789" }),
  emp({ id: "u-psy2", name: "مینا شریفی", email: "sharifi@algonet.ir", roles: ["psych"], teamIds: ["t-hr"], jobTitleId: "j-hr-proc", level: "senior", startDate: d(-1100) }),
  emp({ id: "u-shahed", name: "شاهد رحیمی", email: "shahed@algonet.ir", roles: ["lead"], teamIds: ["t-infra"], jobTitleId: "j-devops", level: "lead", startDate: d(-1800), nationalId: "0034567891" }),
  emp({ id: "u-nima", name: "نیما کاظمی", email: "nima@algonet.ir", roles: ["tech"], teamIds: ["t-infra"], subgroupId: "sg-be", jobTitleId: "j-be", level: "senior+", startDate: d(-1200) }),
  emp({ id: "u-ali", name: "علی توکلی", email: "tavakoli@algonet.ir", roles: ["tech"], teamIds: ["t-infra"], subgroupId: "sg-ops", jobTitleId: "j-devops", level: "senior", startDate: d(-1000) }),
  emp({ id: "u-pari", name: "پریا شمس", email: "shams@algonet.ir", roles: ["tech"], teamIds: ["t-infra"], subgroupId: "sg-fe", jobTitleId: "j-fe", level: "senior", startDate: d(-900) }),
  emp({ id: "u-elham", name: "الهام نادری", email: "naderi@algonet.ir", roles: ["lead"], teamIds: ["t-design"], jobTitleId: "j-pd", level: "lead", startDate: d(-1600) }),
  emp({ id: "u-mahdi", name: "مهدی فراهانی", email: "farahani@algonet.ir", roles: ["lead"], teamIds: ["t-data"], jobTitleId: "j-ds", level: "lead", startDate: d(-1400) }),
  emp({ id: "u-kaveh", name: "کاوه بهرامی", email: "bahrami@algonet.ir", roles: ["tech"], teamIds: ["t-data"], subgroupId: "sg-ml", jobTitleId: "j-ml", level: "senior", startDate: d(-800) }),

  // regular team members (no panel access)
  emp({
    id: "e-reza", name: "رضا احمدی", email: "reza@algonet.ir", teamIds: ["t-infra"], subgroupId: "sg-ops", jobTitleId: "j-devops", level: "junior+",
    startDate: d(-88), nextReviewDate: d(2), hub: HUBS[1], birthDate: d(-9100), birthPlace: "تهران", residence: "تهران، سعادت‌آباد",
  }),
  emp({
    id: "e-sara", name: "سارا کریمی", email: "karimi@algonet.ir", teamIds: ["t-infra"], subgroupId: "sg-be", jobTitleId: "j-be", level: "mid", startDate: d(-420), nextReviewDate: d(30),
    birthDate: d(-10200), birthPlace: "اصفهان", residence: "تهران، یوسف‌آباد",
    reviews: [
      review("r-s1", "probation", 1, "u-shahed", d(-330), [3, 3, 4, 3, 3, 4, 3, 3], "continue"),
      review("r-s2", "performance", 2, "u-shahed", d(-240), [4, 3, 4, 4, 3, 4, 4, 3], "continue"),
      review("r-s3", "performance", 3, "u-shahed", d(-150), [4, 4, 4, 4, 4, 4, 4, 4], "continue"),
      review("r-s4", "performance", 4, "u-shahed", d(-60), [4, 4, 5, 4, 4, 5, 4, 4], "continue"),
    ],
  }),
  emp({
    id: "e-hamid", name: "حمید یزدانی", email: "yazdani@algonet.ir", teamIds: ["t-infra"], subgroupId: "sg-fe", jobTitleId: "j-fe", level: "mid+", startDate: d(-610), nextReviewDate: d(-15),
    reviews: [
      review("r-h1", "probation", 1, "u-shahed", d(-520), [3, 3, 3, 3, 2, 3, 3, 3], "extend"),
      review("r-h2", "probation", 2, "u-shahed", d(-430), [3, 4, 3, 4, 3, 4, 4, 3], "continue"),
      review("r-h3", "performance", 3, "u-shahed", d(-200), [4, 4, 3, 4, 4, 4, 4, 4], "continue"),
      review("r-h4", "performance", 4, "u-shahed", d(-105), [4, 4, 4, 4, 4, 5, 4, 4], "continue"),
    ],
  }),
  emp({ id: "e-bahare", name: "بهاره سلیمی", email: "salimi@algonet.ir", teamIds: ["t-infra"], subgroupId: "sg-fe", jobTitleId: "j-fe", level: "junior+", startDate: d(-230), nextReviewDate: d(-50), hub: HUBS[2] }),
  emp({
    id: "e-omid", name: "امید رنجبر", email: "ranjbar@algonet.ir", teamIds: ["t-infra"], subgroupId: "sg-ops", jobTitleId: "j-devops", level: "senior", startDate: d(-900), nextReviewDate: d(64),
    reviews: [
      review("r-o1", "performance", 5, "u-shahed", d(-300), [4, 4, 4, 4, 3, 4, 4, 4], "continue"),
      review("r-o2", "performance", 6, "u-shahed", d(-210), [4, 4, 4, 5, 4, 5, 4, 4], "continue"),
      review("r-o3", "performance", 7, "u-shahed", d(-118), [5, 4, 4, 5, 4, 5, 5, 4], "continue"),
      review("r-o4", "performance", 8, "u-shahed", d(-26), [5, 5, 4, 5, 4, 5, 5, 5], "continue"),
    ],
  }),
  emp({
    id: "e-ehsan", name: "احسان مقدم", email: "moghadam@algonet.ir", teamIds: ["t-infra"], subgroupId: "sg-be", jobTitleId: "j-be", level: "senior", startDate: d(-1500), nextReviewDate: d(12),
    reviews: [
      review("r-e1", "performance", 9, "u-shahed", d(-260), [4, 4, 4, 4, 4, 4, 4, 4], "continue"),
      review("r-e2", "performance", 10, "u-shahed", d(-170), [4, 3, 4, 4, 3, 4, 4, 4], "continue"),
      review("r-e3", "performance", 11, "u-shahed", d(-78), [4, 4, 4, 4, 4, 4, 5, 4], "continue"),
    ],
  }),
  emp({
    id: "e-mina", name: "مینا صالحی", email: "salehi@algonet.ir", teamIds: ["t-infra"], subgroupId: "sg-be", jobTitleId: "j-be", level: "junior+", startDate: d(-38),
    nextReviewDate: d(52), fromCandidateId: "c-mina", hub: HUBS[0],
  }),
  emp({ id: "e-yasaman", name: "یاسمن فلاحی", email: "fallahi@algonet.ir", teamIds: ["t-design"], subgroupId: "sg-ui", jobTitleId: "j-ui", level: "mid", startDate: d(-500), nextReviewDate: d(20),
    reviews: [review("r-y1", "performance", 3, "u-elham", d(-70), [4, 4, 4, 5, 4, 4, 4, 4], "continue")] }),
  emp({ id: "e-elnaz", name: "الناز رحمانی", email: "rahmani@algonet.ir", teamIds: ["t-design"], subgroupId: "sg-product", jobTitleId: "j-pd", level: "mid", startDate: d(-5), nextReviewDate: d(85), fromCandidateId: "c-elnaz" }),
  emp({ id: "e-masoumeh", name: "معصومه رودبارکی", email: "roudbaraki@algonet.ir", teamIds: ["t-hr"], jobTitleId: "j-hr-proc", level: "mid", startDate: d(-92), nextReviewDate: d(-1) }),
  emp({ id: "e-farid", name: "فرید عباسی", email: "abbasi@algonet.ir", teamIds: ["t-data"], subgroupId: "sg-ml", jobTitleId: "j-ml", level: "mid+", startDate: d(-640), nextReviewDate: d(8),
    reviews: [review("r-f1", "performance", 4, "u-mahdi", d(-95), [4, 4, 3, 4, 4, 4, 4, 4], "continue")] }),
];

// ───── teams ─────
const teams: Team[] = [
  {
    id: "t-infra", code: "1204", name: "زیرساخت", description: "زیرساخت ابری، سرویس‌های بک‌اند و پنل‌های داخلی.", leadId: "u-shahed", active: true, createdAt: d(-2000),
    subgroups: [
      { id: "sg-ops", name: "DevOps", techLeadIds: ["u-ali"] },
      { id: "sg-be", name: "بک‌اند", techLeadIds: ["u-nima"] },
      { id: "sg-fe", name: "فرانت‌اند", techLeadIds: ["u-pari"] },
    ],
    jobTitleIds: ["j-devops", "j-be", "j-fe"],
  },
  {
    id: "t-design", code: "1310", name: "دیزاین", description: "طراحی محصول، رابط کاربری و هویت بصری.", leadId: "u-elham", active: true, createdAt: d(-1700),
    subgroups: [
      { id: "sg-product", name: "طراحی محصول", techLeadIds: ["u-elham"] },
      { id: "sg-ui", name: "رابط کاربری", techLeadIds: ["u-sud"] },
    ],
    jobTitleIds: ["j-pd", "j-ui", "j-gd", "j-motion"],
  },
  {
    id: "t-data", code: "1102", name: "داده و مدل‌سازی", description: "مدل‌های یادگیری ماشین، تحلیل داده و LLM.", leadId: "u-mahdi", active: true, createdAt: d(-1500),
    subgroups: [{ id: "sg-ml", name: "یادگیری ماشین", techLeadIds: ["u-kaveh"] }],
    jobTitleIds: ["j-ds", "j-ml"],
  },
  {
    id: "t-hr", code: "1001", name: "سرمایه انسانی", description: "جذب، فرایندها و فرهنگ سازمانی.", leadId: "u-hr2", active: true, createdAt: d(-2300),
    subgroups: [],
    jobTitleIds: ["j-hr-rec", "j-hr-proc"],
  },
  {
    id: "t-support", code: "1420", name: "پشتیبانی و خدمات مشتریان", description: "", leadId: "u-hr2", active: false, createdAt: d(-900),
    subgroups: [],
    jobTitleIds: [],
  },
];

const jobTitles: JobTitle[] = [
  { id: "j-devops", code: "INF-OPS-001", title: "مهندس DevOps", description: "استقرار، پایش و خودکارسازی زیرساخت.", teamIds: ["t-infra"], active: true },
  { id: "j-be", code: "INF-BE-001", title: "توسعه‌دهنده بک‌اند", description: "طراحی و توسعه سرویس‌ها و API.", teamIds: ["t-infra"], active: true },
  { id: "j-fe", code: "INF-FE-001", title: "توسعه‌دهنده فرانت‌اند", description: "پیاده‌سازی رابط کاربری وب.", teamIds: ["t-infra"], active: true },
  { id: "j-pd", code: "DSG-001", title: "پروداکت دیزاینر", description: "طراحی تجربه و جریان‌های محصول.", teamIds: ["t-design"], active: true },
  { id: "j-ui", code: "DSG-002", title: "UI دیزاینر", description: "طراحی رابط و دیزاین سیستم.", teamIds: ["t-design"], active: true },
  { id: "j-gd", code: "DSG-003", title: "گرافیک دیزاینر", description: "طراحی بصری و هویت برند.", teamIds: ["t-design"], active: true },
  { id: "j-motion", code: "DSG-004", title: "موشن دیزاینر", description: "طراحی انیمیشن و ویدئو.", teamIds: ["t-design"], active: false },
  { id: "j-ds", code: "DAT-001", title: "دانشمند داده", description: "تحلیل داده و ساخت مدل‌های آماری.", teamIds: ["t-data"], active: true },
  { id: "j-ml", code: "DAT-002", title: "مهندس یادگیری ماشین", description: "آموزش و استقرار مدل‌ها.", teamIds: ["t-data"], active: true },
  { id: "j-hr-rec", code: "HR-001", title: "کارشناس جذب", description: "جذب و مصاحبه متقاضیان.", teamIds: ["t-hr"], active: true },
  { id: "j-hr-proc", code: "HR-002", title: "کارشناس فرایند", description: "طراحی و بهبود فرایندهای سازمانی.", teamIds: ["t-hr"], active: true },
  { id: "j-ceo", code: "MGT-001", title: "مدیرعامل", description: "", teamIds: [], active: true },
];

// ───── forms ─────
let cid = 0;
/** old four-section numbering → merged three sections (knowledge + skill are one now) */
const c = (oldSection: 0 | 1 | 2 | 3, title: string, weight: Criterion["weight"], _level?: string, description = ""): Criterion => ({
  id: `cr-${++cid}`, section: (oldSection <= 1 ? 0 : oldSection - 1) as Criterion["section"], title, weight, description,
});

const forms: AssessmentForm[] = [
  {
    id: "f-be", title: "ارزیابی بک‌اند", description: "برای موقعیت‌های توسعه‌دهنده بک‌اند.", version: 2, teamId: "t-infra", level: "all", status: "published", updatedAt: d(-40),
    criteria: [
      c(0, "طراحی API و الگوهای REST", 5, "all", "توانایی طراحی API تمیز و نسخه‌پذیر."),
      c(0, "پایگاه داده و بهینه‌سازی کوئری", 4),
      c(0, "معماری میکروسرویس", 3, "senior"),
      c(1, "کیفیت کد و تست‌نویسی", 5),
      c(1, "حل مسئله و الگوریتم", 4),
      c(2, "Git و CI/CD", 3),
      c(2, "Docker", 2),
      c(3, "ارتباط و کار تیمی", 3),
      c(3, "یادگیری مستقل", 2),
    ],
  },
  {
    id: "f-ops", title: "ارزیابی DevOps", description: "برای مهندسان DevOps سطح سینیور.", version: 1, teamId: "t-infra", level: "senior", status: "published", updatedAt: d(-120),
    criteria: [
      c(0, "شبکه و لینوکس", 5),
      c(0, "Kubernetes", 4, "mid"),
      c(1, "خودکارسازی و اسکریپت‌نویسی", 4),
      c(1, "پایش و رفع خطا", 4),
      c(2, "Terraform و Ansible", 3),
      c(2, "Prometheus و Grafana", 2),
      c(3, "مسئولیت‌پذیری در شرایط بحران", 4),
    ],
  },
  {
    id: "f-fe", title: "ارزیابی فرانت‌اند", description: "", version: 1, teamId: "t-infra", level: "mid", status: "published", updatedAt: d(-200),
    criteria: [
      c(0, "JavaScript و TypeScript", 5),
      c(0, "React و مدیریت state", 4),
      c(1, "پیاده‌سازی دقیق طراحی", 4),
      c(1, "کارایی و دسترس‌پذیری", 3),
      c(2, "ابزارهای build و تست", 2),
      c(3, "همکاری با طراح", 3),
    ],
  },
  {
    id: "f-design", title: "ارزیابی پروداکت دیزاین", description: "طراحی تجربه کاربر و رابط.", version: 1, teamId: "t-design", level: "mid", status: "published", updatedAt: d(-60),
    criteria: [
      c(0, "اصول تجربه کاربری", 5),
      c(0, "پژوهش کاربر", 3, "mid"),
      c(1, "طراحی جریان و وایرفریم", 5),
      c(1, "طراحی رابط و تایپوگرافی", 4),
      c(2, "Figma", 4),
      c(2, "پروتوتایپ تعاملی", 2),
      c(3, "ارائه و دفاع از طراحی", 3),
      c(3, "همکاری با تیم فنی", 3),
    ],
  },
  {
    id: "f-data", title: "ارزیابی علم داده", description: "", version: 1, teamId: "t-data", level: "mid+", status: "published", updatedAt: d(-15),
    criteria: [
      c(0, "آمار و احتمال", 5),
      c(0, "یادگیری ماشین", 5),
      c(1, "پاک‌سازی و تحلیل داده", 4),
      c(2, "Python و کتابخانه‌های داده", 4),
      c(2, "SQL", 3),
      c(3, "بیان نتایج برای مخاطب غیرفنی", 3),
    ],
  },
  {
    id: "f-ui-jr", title: "ارزیابی UI دیزاینر جونیور", description: "نسخه سبک‌تر فرم پروداکت دیزاین برای سطح جونیور.", version: 1, teamId: "t-design", level: "junior", status: "draft", basedOnId: "f-design", updatedAt: d(-2),
    criteria: [
      c(1, "طراحی رابط و تایپوگرافی", 5),
      c(2, "Figma", 5),
      c(2, "دیزاین سیستم", 3),
      c(3, "پذیرش بازخورد", 3),
    ],
  },
];

const positions: Position[] = [
  { id: "p-pd", teamId: "t-design", jobTitleId: "j-pd", formId: "f-design", collab: "full", level: "mid", hub: HUBS[0], description: "طراحی جریان‌های پنل سازمانی.", open: true, createdAt: d(-45) },
  { id: "p-ops", teamId: "t-infra", jobTitleId: "j-devops", formId: "f-ops", collab: "hybrid", level: "senior", hub: HUBS[1], description: "", open: true, createdAt: d(-60) },
  { id: "p-be", teamId: "t-infra", jobTitleId: "j-be", formId: "f-be", collab: "full", level: "junior+", hub: HUBS[0], description: "", open: true, createdAt: d(-80) },
  { id: "p-fe", teamId: "t-infra", jobTitleId: "j-fe", formId: "f-fe", collab: "remote", level: "mid", hub: HUBS[2], description: "", open: false, createdAt: d(-120) },
  { id: "p-ds", teamId: "t-data", jobTitleId: "j-ds", formId: "f-data", collab: "full", level: "mid+", hub: HUBS[0], description: "", open: true, createdAt: d(-20) },
  { id: "p-rec", teamId: "t-hr", jobTitleId: "j-hr-rec", formId: "f-design", collab: "part", level: "junior", hub: HUBS[0], description: "", open: true, createdAt: d(-6) },
];

// ───── candidates ─────
let sid = 0;
const sub = (userId: string, at?: number, verdict?: Submission["verdict"], score?: number, summary?: string): Submission => ({
  userId, submittedAt: at, verdict, score, summary,
});
const st = (type: StageType, interviewDate: number, submissions: Submission[], cancelled = false): Stage => ({
  id: `s-${++sid}`, type, interviewDate, submissions, cancelled,
});

type CandSeed = Omit<Candidate, "history" | "createdBy" | "links" | "hrNotes" | "announced"> & Partial<Candidate>;
const cand = (x: CandSeed): Candidate => ({ history: [], createdBy: "u-hr", links: [], hrNotes: "", announced: false, ...x });

const candidates: Candidate[] = [
  cand({
    id: "c-negar", firstName: "نگار", lastName: "حسینی", nationalId: "0084512365", phone: "09121234567", email: "negar.h@gmail.com", degree: "کارشناسی ارشد", field: "طراحی صنعتی",
    experienceYears: 4, experienceMonths: 6, resumeReceivedAt: d(-12), positionId: "p-pd", decision: "pending", createdAt: d(-9, 9),
    links: ["https://linkedin.com/in/negar-hosseini", "https://dribbble.com/negarh"], resumeFile: "Negar-Hosseini-CV.pdf",
    hrNotes: "از طریق معرفی همکاران. نمونه‌کار قوی در طراحی پنل.",
    stages: [
      st("hr", d(-7, 11), [sub("u-hr", d(-6, 15), "approve", undefined, "ارتباط مؤثر و علاقه‌مند به کار تیمی.")]),
      st("tech", d(-2, 14), [sub("u-sud")]),
      st("lead", d(3, 10), [sub("u-elham")]),
      st("ceo", d(6, 12), [sub("u-ceo")]),
    ],
  }),
  cand({
    id: "c-arash", firstName: "آرش", lastName: "کیانی", nationalId: "0071234598", phone: "09351234876", email: "arash.kiani@outlook.com", degree: "کارشناسی", field: "مهندسی کامپیوتر",
    experienceYears: 7, experienceMonths: 0, resumeReceivedAt: d(-17), positionId: "p-ops", decision: "pending", createdAt: d(-14, 10), links: ["https://github.com/arashk"],
    stages: [
      st("tech", d(-12, 10), [sub("u-nima", d(-9, 12), "approve", 78, "حل مسئله منطقی و آشنایی عمیق با لینوکس و Kubernetes.")]),
      st("psych", d(-9, 10), [sub("u-psy2", d(-8, 13), "approve", undefined, "ثبات هیجانی خوب و رغبت بالا به کار فنی.")]),
      st("hr", d(-5, 11), [sub("u-hr", d(-3, 10), "approve", undefined, "الزامات همکاری را پذیرفت.")]),
      st("lead", d(2, 11), [sub("u-shahed")]),
      st("ceo", d(5, 12), [sub("u-ceo")]),
    ],
  }),
  cand({
    id: "c-sara", firstName: "سارا", lastName: "مرادی", nationalId: "0065478912", phone: "09199876543", email: "sara.moradi@gmail.com", degree: "کارشناسی", field: "مهندسی نرم‌افزار",
    experienceYears: 1, experienceMonths: 8, resumeReceivedAt: d(-24), positionId: "p-be", decision: "pending", createdAt: d(-20, 9),
    stages: [
      st("hr", d(-19, 10), [sub("u-hr", d(-18, 14), "approve", undefined, "منظم و پیگیر؛ با قوانین حضور مشکلی ندارد.")]),
      st("tech", d(-15, 11), [sub("u-nima", d(-13, 17), "training", 58, "مبانی خوب است ولی در طراحی پایگاه داده ضعف دارد.")]),
      st("psych", d(-11, 10), [sub("u-psy2", d(-10, 12), "reject", undefined, "در آزمون هوش هیجانی نتیجه پایین داشت.")]),
      st("lead", d(-6, 15), [sub("u-shahed", d(-5, 11), "approve", undefined, "با آموزش کوتاه به تیم بک‌اند اضافه شود.")]),
      st("ceo", d(-1, 12), [sub("u-ceo")]),
    ],
  }),
  cand({
    id: "c-pouya", firstName: "پویا", lastName: "رستمی", nationalId: "0059874123", phone: "09124567890", email: "pouya.r@yahoo.com", degree: "کارشناسی", field: "علوم کامپیوتر",
    experienceYears: 3, experienceMonths: 2, resumeReceivedAt: d(-33), positionId: "p-fe", decision: "rejected", decisionAt: d(-18, 13), decisionReason: "سطح فنی کمتر از نیاز موقعیت.", createdAt: d(-30, 9),
    announced: true,
    stages: [
      st("tech", d(-28, 10), [sub("u-nima", d(-26, 15), "reject", 35, "در React و TypeScript ضعف جدی دارد.")]),
      st("hr", d(-24, 11), [sub("u-hr", d(-21, 10), "approve", undefined, "با شرایط دورکاری موافق است.")]),
      st("lead", d(-17, 10), [sub("u-shahed")], true),
      st("ceo", d(-14, 10), [sub("u-ceo")], true),
    ],
    history: [{ at: d(-18, 13), userId: "u-ceo", text: "تصمیم نهایی: رد شده" }],
  }),
  cand({
    id: "c-mina", firstName: "مینا", lastName: "صالحی", nationalId: "0045698712", phone: "09361112233", email: "mina.salehi@gmail.com", degree: "کارشناسی ارشد", field: "مهندسی نرم‌افزار",
    experienceYears: 2, experienceMonths: 4, resumeReceivedAt: d(-62), positionId: "p-be", decision: "accepted", decisionAt: d(-40, 12), createdAt: d(-58, 9), employeeId: "e-mina", announced: true,
    stages: [
      st("hr", d(-56, 10), [sub("u-hr", d(-55, 12), "approve", undefined, "آماده شروع از ماه آینده.")]),
      st("tech", d(-52, 10), [sub("u-nima", d(-50, 18), "approve", 81, "کد تمیز و تست‌نویسی خوب.")]),
      st("lead", d(-47, 10), [sub("u-shahed", d(-46, 12), "approve", undefined, "مناسب تیم بک‌اند.")]),
      st("ceo", d(-42, 10), [sub("u-ceo", d(-41, 11), "approve", undefined, "پذیرش با سطح جونیور پلاس.")]),
    ],
    history: [{ at: d(-40, 12), userId: "u-ceo", text: "تصمیم نهایی: پذیرفته‌شده" }],
  }),
  cand({
    id: "c-kamran", firstName: "کامران", lastName: "نوری", nationalId: "0032165498", phone: "09127778899", email: "k.nouri@gmail.com", degree: "کارشناسی", field: "مهندسی فناوری اطلاعات",
    experienceYears: 5, experienceMonths: 0, resumeReceivedAt: d(-15), positionId: "p-ops", decision: "pending", createdAt: d(-12, 9),
    stages: [
      st("hr", d(-10, 11), [sub("u-hr")]),
      st("tech", d(-1, 10), [sub("u-nima")]),
      st("ceo", d(5, 10), [sub("u-ceo")]),
    ],
  }),
  cand({
    id: "c-leila", firstName: "لیلا", lastName: "جعفری", nationalId: "0021459876", phone: "09381234321", email: "leila.jafari@gmail.com", degree: "دکتری", field: "آمار",
    experienceYears: 3, experienceMonths: 9, resumeReceivedAt: d(-6), positionId: "p-ds", decision: "pending", createdAt: d(-4, 10),
    stages: [
      st("tech", d(1, 14), [sub("u-nima")]),
      st("hr", d(4, 11), [sub("u-hr")]),
      st("ceo", d(8, 10), [sub("u-ceo")]),
    ],
  }),
  cand({
    id: "c-behnam", firstName: "بهنام", lastName: "اسدی", nationalId: "0019876543", phone: "09107654321", email: "behnam.asadi@gmail.com", degree: "کارشناسی", field: "مهندسی برق",
    experienceYears: 6, experienceMonths: 3, resumeReceivedAt: d(-3), positionId: "p-ops", decision: "pending", createdAt: d(-2, 11),
    stages: [
      st("hr", d(0, 15), [sub("u-hr")]),
      st("tech", d(3, 11), [sub("u-nima")]),
      st("ceo", d(7, 10), [sub("u-ceo")]),
    ],
  }),
  cand({
    id: "c-elnaz", firstName: "الناز", lastName: "رحمانی", nationalId: "0098712345", phone: "09129998877", email: "elnaz.rahmani@gmail.com", degree: "کارشناسی", field: "گرافیک",
    experienceYears: 3, experienceMonths: 0, resumeReceivedAt: d(-28), positionId: "p-pd", decision: "accepted", decisionAt: d(-5, 12), createdAt: d(-25, 9), employeeId: "e-elnaz", announced: false,
    stages: [
      st("hr", d(-23, 10), [sub("u-hr", d(-22, 14), "approve", undefined, "علاقه زیاد به کار تیمی.")]),
      st("tech", d(-19, 10), [sub("u-sud", d(-16, 12), "approve", 76, "تسلط خوب بر Figma و جریان‌نویسی.")]),
      st("lead", d(-12, 10), [sub("u-elham", d(-10, 16), "approve", undefined, "هماهنگ با سبک کار تیم.")]),
      st("ceo", d(-7, 10), [sub("u-ceo", d(-6, 11), "approve", undefined, "پذیرفته شد.")]),
    ],
    history: [{ at: d(-5, 12), userId: "u-ceo", text: "تصمیم نهایی: پذیرفته‌شده" }],
  }),
  cand({
    id: "c-hoda", firstName: "هدی", lastName: "کرمانی", nationalId: "0011223344", phone: "09141112222", email: "hoda.kermani@gmail.com", degree: "کارشناسی", field: "مدیریت منابع انسانی",
    experienceYears: 0, experienceMonths: 10, resumeReceivedAt: d(-70), positionId: "p-rec", decision: "rejected", decisionAt: d(-50, 12), createdAt: d(-68, 9), announced: true,
    stages: [
      st("hr", d(-66, 10), [sub("u-hr", d(-65, 12), "reject", undefined, "با ساعت کاری پاره‌وقت سازگار نبود.")]),
      st("ceo", d(-55, 10), [sub("u-ceo", d(-52, 10), "reject", undefined, "")]),
    ],
  }),
  cand({
    id: "c-ramin", firstName: "رامین", lastName: "فرهادی", nationalId: "0076543219", phone: "09123334455", email: "ramin.farhadi@gmail.com", degree: "کارشناسی ارشد", field: "روان‌شناسی صنعتی",
    experienceYears: 2, experienceMonths: 0, resumeReceivedAt: d(-4), positionId: "p-rec", decision: "pending", createdAt: d(-1, 10),
    stages: [
      st("psych", d(1, 10), [sub("u-psy2")]),
      st("hr", d(4, 11), [sub("u-hr")]),
      st("ceo", d(6, 10), [sub("u-ceo")]),
    ],
  }),
];

function seedNotifications(): AppNotification[] {
  let n = 0;
  const mk = (userId: string, text: string, minsAgo: number, href: string, tone: AppNotification["tone"], read = false): AppNotification => ({
    id: `n-${++n}`, userId, text, at: Date.now() - minsAgo * 60000, href, tone, read,
  });
  return [
    mk("u-sud", "نوبت شماست: مصاحبه فنی با نگار حسینی برای پروداکت دیزاینر.", 60 * 24 * 6, "/candidates/c-negar", "info"),
    mk("u-hr", "نوبت شماست: مصاحبه منابع انسانی با بهنام اسدی برای مهندس DevOps.", 60 * 23, "/candidates/c-behnam", "info"),
    mk("u-psy2", "نوبت شماست: ارزیابی روان‌شناختی رامین فرهادی برای کارشناس جذب.", 60 * 20, "/candidates/c-ramin", "info"),
    mk("u-ceo", "همه مراحل سارا مرادی ثبت شد. منتظر مصاحبه و تصمیم شماست.", 60 * 20, "/candidates/c-sara", "info"),
    mk("u-ceo", "متقاضی جدید ثبت شد: رامین فرهادی برای کارشناس جذب.", 60 * 26, "/candidates/c-ramin", "info", true),
    mk("u-shahed", "نوبت شماست: مصاحبه سرپرست تیم با آرش کیانی.", 60 * 5, "/candidates/c-arash", "info"),
    mk("u-nima", "مرحله قبل (مصاحبه منابع انسانی) کامران نوری هنوز ثبت نشده است.", 60 * 8, "/candidates/c-kamran", "warning"),
    mk("u-nima", "نوبت شماست: مصاحبه فنی با لیلا جعفری برای دانشمند داده.", 60 * 30, "/candidates/c-leila", "info"),
    mk("u-elham", "مصاحبه سرپرست تیم با نگار حسینی ۳ روز دیگر است.", 60 * 2, "/candidates/c-negar", "info"),
  ];
}

export function createSeed(): DataState {
  return {
    version: DATA_VERSION,
    teams,
    employees,
    jobTitles,
    forms,
    positions,
    candidates,
    reminders: [
      { id: "rm-1", title: "هماهنگی اتاق جلسه برای مصاحبه‌های هفته بعد", date: d(1), repeat: "weekly", ownerId: "u-hr" },
      { id: "rm-2", title: "بازبینی فرم ارزیابی پروداکت دیزاین", date: d(4), repeat: "none", ownerId: "u-sud" },
      { id: "rm-3", title: "جلسه هفتگی تیم زیرساخت", date: d(2), repeat: "weekly", ownerId: "u-shahed" },
      { id: "rm-4", title: "مرور گزارش زمان جذب ماهانه", date: d(9), repeat: "monthly", ownerId: "u-ceo" },
    ],
    notifications: seedNotifications(),
    hubs: HUBS,
    reminderSettings: {},
    system: { submitWindowDays: 3, reviewCycleMonths: 3, unreviewedAlertMonths: 6 },
  };
}

// ───── sample sign-in accounts (prototype only) ─────
export const SAMPLE_PASSWORD = "Arzyab@1405";

export interface SampleAccount {
  userId: string;
  email: string;
  password: string;
  /** the role this account demonstrates */
  role: import("./types").Role;
  /** short note shown under the name, e.g. the team */
  note: string;
}

/** Every switchable account. Evaluator pickers list only these people. */
export const SAMPLE_ACCOUNTS: SampleAccount[] = [
  { userId: "u-ceo", email: "ceo@algonet.ir", password: SAMPLE_PASSWORD, role: "ceo", note: "همه تیم‌ها" },
  { userId: "u-hr", email: "mohebali@algonet.ir", password: SAMPLE_PASSWORD, role: "hr", note: "سرمایه انسانی" },
  { userId: "u-psy2", email: "sharifi@algonet.ir", password: SAMPLE_PASSWORD, role: "psych", note: "سرمایه انسانی" },
  { userId: "u-nima", email: "nima@algonet.ir", password: SAMPLE_PASSWORD, role: "tech", note: "تیم زیرساخت" },
  { userId: "u-sud", email: "sudabeh@algonet.ir", password: SAMPLE_PASSWORD, role: "tech", note: "تیم دیزاین" },
  { userId: "u-shahed", email: "shahed@algonet.ir", password: SAMPLE_PASSWORD, role: "lead", note: "تیم زیرساخت" },
  { userId: "u-elham", email: "naderi@algonet.ir", password: SAMPLE_PASSWORD, role: "lead", note: "تیم دیزاین" },
];
export const SWITCHABLE_IDS = SAMPLE_ACCOUNTS.map((a) => a.userId);
