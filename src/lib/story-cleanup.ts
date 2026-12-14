// 投稿文字整理（不使用 AI、不連外部服務，前台和後端共用）
// 1. 髒話自動用＊遮掉  2. 隱藏電話、Email、網址等個資  3. 整理多餘的空白、換行、重複標點

// ── 髒話詞庫 ──
// 會誤傷正常詞的字（幹、操、靠）只在明確的罵人組合才遮，例如「幹部、操作、可靠」不會被遮
const PROFANITY_WORDS = [
  // 中文
  "幹你娘", "幹您娘", "幹你老師", "幹你媽", "幹他媽", "幹她媽", "幹你", "幹他", "幹妳", "幹她", "幹恁娘", "姦你娘",
  "操你媽", "操你娘", "操你", "操他媽", "操他", "肏",
  "他媽的", "他馬的", "她媽的", "你媽的", "尼瑪",
  "靠北", "靠杯", "靠腰", "靠夭", "靠么", "哭夭", "哭爸", "哭么",
  "機掰", "雞掰", "機八", "雞巴", "機巴", "GY",
  "三小", "啥小", "洨", "北七", "白癡", "白痴", "智障", "低能", "腦殘", "腦包",
  "王八蛋", "王八", "混蛋", "混帳", "賤人", "賤貨", "婊子", "畜生", "畜牲", "垃圾人", "人渣", "去死", "死全家",
  "狗娘養的", "狗屎", "屁眼", "屌", "破麻",
  // 英文（不分大小寫，只遮完整單字）
  "fuck", "fucking", "fucker", "fucked", "motherfucker", "shit", "bullshit", "bitch", "asshole", "bastard", "dick", "cunt", "wtf", "stfu", "damn",
];

// 「幹」單獨出現（前後是標點、空白或開頭結尾）時當作罵人，例如「幹！」「…，幹，」
const STANDALONE_GAN = /(^|[\s，。！？、；：,.!?~～…「」『』()（）])(幹+)(?=$|[\s，。！？、；：,.!?~～…「」『』()（）])/g;

function escapeRegex(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const CJK_WORDS = PROFANITY_WORDS.filter((w) => /[^\x00-\x7F]/.test(w) || w === "GY")
  .sort((a, b) => b.length - a.length);
const EN_WORDS = PROFANITY_WORDS.filter((w) => /^[a-z]+$/.test(w)).sort((a, b) => b.length - a.length);

// 中文詞：字中間夾空白或符號也抓得到（例如「幹 你 娘」「靠.北」）
const CJK_RE = new RegExp(
  CJK_WORDS.map((w) => Array.from(w).map(escapeRegex).join("[\\s*＊._\\-·。]?")).join("|"),
  "gi",
);
// 英文：完整單字，允許中間用 * 或符號遮一半（f*ck、sh!t）
const EN_RE = new RegExp(`\\b(?:${EN_WORDS.map((w) => w.split("").map((c, i) => (i > 0 && i < w.length - 1 ? `[${c}*!@#$%]` : c)).join("")).join("|")})\\b`, "gi");
// 「GY」只在單獨出現時才算（避免遮到英文縮寫）
const SHORT_ALONE = new Set(["GY"]);

const stars = (s: string) => "＊".repeat(Array.from(s.replace(/\s/g, "")).length || 1);

export function maskProfanity(text: string) {
  let count = 0;
  let out = text.replace(CJK_RE, (m, offset: number, whole: string) => {
    if (SHORT_ALONE.has(m.toUpperCase())) {
      const before = whole[offset - 1] ?? "";
      const after = whole[offset + m.length] ?? "";
      if (/[0-9A-Za-z]/.test(before) || /[0-9A-Za-z]/.test(after)) return m;
    }
    count++;
    return stars(m);
  });
  out = out.replace(EN_RE, (m) => {
    count++;
    return stars(m);
  });
  out = out.replace(STANDALONE_GAN, (_m, pre: string, gan: string) => {
    count++;
    return pre + stars(gan);
  });
  return { text: out, count };
}

// ── 個資：電話、Email、網址、LINE ID ──
const HIDDEN = "〔已隱藏〕";
const PII_PATTERNS: RegExp[] = [
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, // Email
  /(?:https?:\/\/|www\.)[A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]+/gi, // 網址（只抓英數符號，遇到中文就停）
  /(?:\+?886[-\s]?|0)9\d{2}[-\s]?\d{3}[-\s]?\d{3}/g, // 手機
  /\(?0\d{1,2}\)?[-\s]?\d{3,4}[-\s]?\d{4}/g, // 市話
  /(?:line\s*(?:id)?|賴)\s*[:：]?\s*@?[A-Za-z0-9._-]{3,}/gi, // LINE ID
];

export function maskPersonalInfo(text: string) {
  let count = 0;
  let out = text;
  for (const re of PII_PATTERNS) {
    out = out.replace(re, () => {
      count++;
      return HIDDEN;
    });
  }
  return { text: out, count };
}

// ── 排版整理：空白、換行、重複標點、半形標點 ──
export function tidyText(text: string) {
  let count = 0;
  const rule = (re: RegExp, to: string | ((...a: string[]) => string)) => {
    out = out.replace(re, (...args) => {
      const m = args[0] as string;
      const next = typeof to === "string" ? to : to(...(args as string[]));
      if (next !== m) count++;
      return next;
    });
  };
  let out = text.replace(/\r\n?/g, "\n");
  rule(/[ \t　]+\n/g, "\n"); // 行尾空白
  rule(/\n{3,}/g, "\n\n"); // 太多空行
  rule(/[ \t　]{2,}/g, " "); // 連續空白
  // 中文字旁邊的半形標點改全形
  // （只吃同一行的空白，不吃換行，段落才不會黏在一起）
  rule(/([一-鿿])[ \t]*,[ \t]*/g, (_m, a) => `${a}，`);
  rule(/([一-鿿])[ \t]*![ \t]*/g, (_m, a) => `${a}！`);
  rule(/([一-鿿])[ \t]*\?[ \t]*/g, (_m, a) => `${a}？`);
  rule(/([一-鿿])[ \t]*:[ \t]*/g, (_m, a) => `${a}：`);
  rule(/([一-鿿]);[ \t]*/g, (_m, a) => `${a}；`);
  // 重複標點
  rule(/[!！]{3,}/g, "！！");
  rule(/[?？]{3,}/g, "？？");
  rule(/(?:[!！?？]){4,}/g, "？！");
  rule(/[，,]{2,}/g, "，");
  rule(/。{2,}|\.{4,}|…{2,}/g, "……");
  rule(/[~～]{3,}/g, "～");
  // 太長的重複字（哈哈哈哈哈哈 → 哈哈哈、啊啊啊啊啊 → 啊啊啊）
  rule(/(\S)\1{4,}/gu, (_m, c) => c.repeat(3));
  out = out.trim();
  return { text: out, count };
}

export type CleanupReport = { text: string; profanity: number; personal: number; tidy: number };

// 全部做一次：投稿送出時（伺服器）和「幫我整理文字」按鈕（前台、後台）都用這個
export function cleanupStory(text: string): CleanupReport {
  const a = maskProfanity(text);
  const b = maskPersonalInfo(a.text);
  const c = tidyText(b.text);
  return { text: c.text, profanity: a.count, personal: b.count, tidy: c.count };
}

export function hasProfanity(text: string) {
  return maskProfanity(text).count > 0;
}
