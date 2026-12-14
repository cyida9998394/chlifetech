// 職場鬼故事投稿：前台表單和後端驗證共用的選項、字數限制、授權文字
// （這個檔案不碰資料庫，前台元件也可以 import）

export const STORY_MIN_LENGTH = 20;
export const STORY_MAX_LENGTH = 3000;
export const NOTE_MAX_LENGTH = 1000;
export const EPISODE_MAX_LENGTH = 40;
// 職業選「其他」時自己填的文字
export const INDUSTRY_OTHER_MAX_LENGTH = 30;

// CH 斜槓研究所 YouTube 頻道（訂閱按鈕用）；sub_confirmation=1 會直接跳出訂閱確認
export const YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@%E6%89%BF%E7%A6%BE%E7%94%9F%E6%B4%BB%E7%A7%91%E6%8A%80?sub_confirmation=1";

// 故事欄位下的投稿規範
export const STORY_RULES = "禁止髒話、人身攻擊及歧視用語，也請勿寫出真實姓名、公司名稱或聯絡方式（不雅用語會自動以＊＊遮蔽）。";

// 一篇投稿寫一則故事
export const STORY_ONE_RULE = "原則上一篇投稿請寫一則故事，有好幾個故事請分開投稿，方便我們挑選和改編。";

// 故事欄位下的說明
export const STORY_HINT = "簡短描述就可以了！由於短劇影片的長度有限，改編時會盡量貼近事實，但可能會調整部分細節，還請見諒 🙏";

// 職業／產業（選填；空字串 = 沒填）
export const STORY_INDUSTRIES = [
  { value: "tech", label: "工程師／科技業" },
  { value: "manufacturing", label: "製造業／工廠" },
  { value: "office", label: "行政／會計" },
  { value: "sales", label: "業務／服務業" },
  { value: "other", label: "其他" },
] as const;
export type StoryIndustry = (typeof STORY_INDUSTRIES)[number]["value"];

// 顯示用：選「其他」且有填文字時，顯示「其他：填的文字」
export function industryLabel(value?: string | null, other?: string | null) {
  if (value === "other" && other) return `其他：${other}`;
  return STORY_INDUSTRIES.find((i) => i.value === value)?.label ?? "未填寫";
}
export function isStoryIndustry(value: unknown): value is StoryIndustry {
  return STORY_INDUSTRIES.some((i) => i.value === value);
}

// 投稿狀態
export const STORY_STATUSES = [
  { value: "pending", label: "待審核", badge: "bg-amber-100 text-amber-800" },
  { value: "accepted", label: "已採用", badge: "bg-sky-100 text-sky-800" },
  { value: "producing", label: "製作中", badge: "bg-violet-100 text-violet-800" },
  { value: "published", label: "已發布", badge: "bg-green-100 text-green-800" },
  { value: "rejected", label: "不採用", badge: "bg-slate-200 text-slate-600" },
] as const;
export type StoryStatus = (typeof STORY_STATUSES)[number]["value"];

export function statusInfo(value?: string | null) {
  return STORY_STATUSES.find((s) => s.value === value) ?? STORY_STATUSES[0];
}
export function isStoryStatus(value: unknown): value is StoryStatus {
  return STORY_STATUSES.some((s) => s.value === value);
}

// 標成「不採用」後幾天自動刪除
export const REJECTED_RETENTION_DAYS = 180;

// 授權文字：內容有改就把版本號加一，舊投稿會留著當時同意的版本和全文
export const CONSENT_VERSION = "2026-12-v1";
export const CONSENT_TEXT =
  "我確認投稿內容為本人有權分享的經歷，並同意 CH 斜槓研究所在匿名化及戲劇化處理後，將投稿故事改編、製作及公開發布為 AI 短劇，並可經審核及匿名化後於本網站公開展示。";

export const PRIVACY_NOTICE =
  "本表單不要求提供真實姓名及電子郵件。請勿填寫可識別個人身分的資訊、公司機密或其他敏感資料。投稿內容經審核後，可能被匿名改編成短劇，或匿名展示於本頁，不保證每篇投稿都會採用。";

// YouTube 影片連結只接受 youtube.com / youtu.be 的 https 網址
export function isYoutubeUrl(value: string) {
  try {
    const u = new URL(value);
    if (u.protocol !== "https:") return false;
    const host = u.hostname.replace(/^www\.|^m\./, "");
    return host === "youtube.com" || host === "youtu.be";
  } catch {
    return false;
  }
}

// 投稿編號顯示：#0001
export function storyNoLabel(no?: number | null) {
  return `#${String(no ?? 0).padStart(4, "0")}`;
}
