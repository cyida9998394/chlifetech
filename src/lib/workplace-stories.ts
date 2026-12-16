import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { connectDB } from "@/lib/db";
import { CounterModel } from "@/models/counter";
import { StorySubmitAttemptModel } from "@/models/story-submit-attempt";
import { WorkplaceStoryModel } from "@/models/workplace-story";
import { taipeiDayStart } from "@/lib/order-report";
import { cleanupStory, maskProfanity } from "@/lib/story-cleanup";
import {
  INDUSTRY_OTHER_MAX_LENGTH,
  STORY_MAX_LENGTH,
  STORY_MIN_LENGTH,
  isStoryIndustry,
  isStoryStatus,
  isYoutubeUrl,
  type StoryIndustry,
  type StoryStatus,
} from "@/lib/workplace-story-options";

function secret() {
  const s = process.env.JWT_SECRET;
  if (!s) throw new Error("缺少 JWT_SECRET 環境變數。");
  return s;
}

// ── 防機器人：表單票券（伺服器簽章的開啟時間），太快送出或偽造的票券都會被擋 ──
const MIN_FILL_MS = 3_000;
const MAX_TICKET_AGE_MS = 24 * 60 * 60 * 1000;

export function issueFormTicket(now = Date.now()) {
  const ts = String(now);
  const sig = createHmac("sha256", secret()).update(`story-ticket:${ts}`).digest("base64url");
  return `${ts}.${sig}`;
}

export function checkFormTicket(ticket: unknown, now = Date.now()): "ok" | "too-fast" | "invalid" {
  if (typeof ticket !== "string" || ticket.length > 100) return "invalid";
  const [ts, sig] = ticket.split(".");
  if (!ts || !sig || !/^\d{10,16}$/.test(ts)) return "invalid";
  const expected = createHmac("sha256", secret()).update(`story-ticket:${ts}`).digest();
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return "invalid";
  const age = now - Number(ts);
  if (age < MIN_FILL_MS) return "too-fast";
  if (age > MAX_TICKET_AGE_MS) return "invalid";
  return "ok";
}

// ── 速率限制：來源（IP）只存雜湊代碼，每天換一次鹽，無法反推 ──
export function sourceHash(headers: Headers) {
  const ip =
    headers.get("x-real-ip") ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  const day = new Date().toISOString().slice(0, 10);
  return createHash("sha256").update(`${secret()}:${day}:${ip}`).digest("base64url").slice(0, 32);
}

const LIMITS = {
  submit: [
    { windowMs: 10 * 60 * 1000, max: 3 },
    { windowMs: 24 * 60 * 60 * 1000, max: 10 },
  ],
  edit: [
    { windowMs: 10 * 60 * 1000, max: 30 },
    { windowMs: 24 * 60 * 60 * 1000, max: 200 },
  ],
} as const;

// 回傳 true = 還沒超過上限（並記一次）；false = 太頻繁
export async function takeRateLimit(hash: string, kind: keyof typeof LIMITS) {
  await connectDB();
  const now = Date.now();
  for (const { windowMs, max } of LIMITS[kind]) {
    const count = await StorySubmitAttemptModel.countDocuments({
      sourceHash: hash,
      kind,
      createdAt: { $gte: new Date(now - windowMs) },
    });
    if (count >= max) return false;
  }
  await StorySubmitAttemptModel.create({ sourceHash: hash, kind });
  return true;
}

// ── 投稿者修改用的密鑰：只給投稿者一次，資料庫只存雜湊 ──
export function newEditToken() {
  return randomBytes(24).toString("base64url");
}
export function hashEditToken(token: string) {
  return createHash("sha256").update(`story-edit:${token}`).digest("hex");
}
export function isEditTokenShape(token: unknown): token is string {
  return typeof token === "string" && /^[A-Za-z0-9_-]{32}$/.test(token);
}

// ── 輸入驗證（只接受字串，避免 NoSQL Injection 把物件塞進查詢）──
// 統一換行、去掉控制字元，前後空白去掉
export function cleanText(value: unknown) {
  if (typeof value !== "string") return null;
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

export type StoryInput = { industry: "" | StoryIndustry; industryOther: string; storyContent: string };

export function validateStoryInput(body: Record<string, unknown>): { ok: true; data: StoryInput } | { ok: false; message: string } {
  const industry = body.industry ?? "";
  if (industry !== "" && !isStoryIndustry(industry)) return { ok: false, message: "職業／產業選項不正確。" };
  // 選「其他」才保留自己填的文字；換行一律變空白
  const otherRaw = body.industryOther ?? "";
  const industryOther = industry === "other" ? maskProfanity((cleanText(otherRaw) ?? "").replace(/\s+/g, " ")).text : "";
  if (typeof otherRaw !== "string") return { ok: false, message: "職業／產業格式不正確。" };
  if (industryOther.length > INDUSTRY_OTHER_MAX_LENGTH) return { ok: false, message: `職業／產業最多 ${INDUSTRY_OTHER_MAX_LENGTH} 個字。` };
  // 自動遮髒話、藏個資、整理標點（投稿者沒按「幫我整理文字」也會處理）
  const raw = cleanText(body.storyContent);
  const storyContent = raw ? cleanupStory(raw).text : raw;
  if (!storyContent) return { ok: false, message: "請寫下你的職場鬼故事。" };
  if (storyContent.length < STORY_MIN_LENGTH) return { ok: false, message: `故事至少要 ${STORY_MIN_LENGTH} 個字，多說一點細節吧！` };
  if (storyContent.length > STORY_MAX_LENGTH) return { ok: false, message: `故事最多 ${STORY_MAX_LENGTH} 個字。` };
  return { ok: true, data: { industry: industry as "" | StoryIndustry, industryOther, storyContent } };
}

export async function nextStoryNo() {
  const counter = await CounterModel.findOneAndUpdate(
    { key: "workplace-story" },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after" },
  );
  return counter!.seq;
}

// ── 前台：公開展示的投稿（只給公開版內容，不給原文、備註、授權紀錄） ──
export async function getPublicStories(limit = 30) {
  await connectDB();
  const rows = await WorkplaceStoryModel.find({ isPublic: true })
    .sort({ publishedAt: -1, createdAt: -1 })
    .limit(limit)
    .select({ storyNo: 1, industry: 1, industryOther: 1, publicContent: 1, publishedAt: 1, createdAt: 1, youtubeUrl: 1, episodeNumber: 1 })
    .lean();
  return rows.map((r) => ({
    id: r._id.toString(),
    storyNo: r.storyNo,
    industry: r.industry ?? "",
    industryOther: r.industryOther ?? "",
    content: r.publicContent ?? "",
    date: r.publishedAt ?? r.createdAt,
    // 只給合法的 YouTube 網址（後台存檔時已檢查，這裡再擋一次）
    youtubeUrl: r.youtubeUrl && isYoutubeUrl(r.youtubeUrl) ? r.youtubeUrl : "",
    episode: r.episodeNumber ?? "",
  }));
}

// ── 後台：查詢條件（網址參數）──
export type StoryQuery = { q: string; industry: string; status: "" | StoryStatus | "public"; from: string; to: string };
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function readStoryQuery(params: Record<string, string | string[] | undefined>): StoryQuery {
  const str = (key: string) => (typeof params[key] === "string" ? (params[key] as string).trim() : "");
  const status = str("status");
  const industry = str("industry");
  return {
    q: str("q").slice(0, 50),
    industry: industry === "none" || isStoryIndustry(industry) ? industry : "",
    status: status === "public" || isStoryStatus(status) ? (status as StoryQuery["status"]) : "",
    from: DATE.test(str("from")) ? str("from") : "",
    to: DATE.test(str("to")) ? str("to") : "",
  };
}

function escapeRegex(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function findStories(query: StoryQuery) {
  await connectDB();
  const filter: Record<string, unknown> = {};
  if (query.q) {
    const re = new RegExp(escapeRegex(query.q), "i");
    const no = Number(query.q.replace(/^#/, ""));
    filter.$or = [
      { storyContent: re },
      { industryOther: re },
      { adminNotes: re },
      { episodeNumber: re },
      ...(Number.isInteger(no) && no > 0 ? [{ storyNo: no }] : []),
    ];
  }
  if (query.industry) filter.industry = query.industry === "none" ? "" : query.industry;
  if (query.status === "public") filter.isPublic = true;
  else if (query.status) filter.status = query.status;
  if (query.from || query.to) {
    const range: Record<string, Date> = {};
    const from = taipeiDayStart(query.from);
    const to = taipeiDayStart(query.to);
    if (from) range.$gte = from;
    if (to) range.$lt = new Date(to.getTime() + 24 * 60 * 60 * 1000);
    filter.createdAt = range;
  }
  return WorkplaceStoryModel.find(filter).sort({ createdAt: -1 }).limit(500).lean();
}

// 幾天內會被自動刪除（不採用）的投稿數量
export async function countPurgingSoon(days: number) {
  await connectDB();
  return WorkplaceStoryModel.countDocuments({ purgeAt: { $ne: null, $lte: new Date(Date.now() + days * 24 * 60 * 60 * 1000) } });
}
