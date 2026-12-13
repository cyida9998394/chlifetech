// 科技文章的分類（前台、後台共用）；後台「科技文章管理」可以改名、新增、調整順序
export type ArticleCategory = { slug: string; name: string; en: string };

export const DEFAULT_ARTICLE_CATEGORIES: ArticleCategory[] = [
  { slug: "robotics", name: "機器人科技", en: "Robotics" },
  { slug: "ai", name: "人工智慧", en: "Artificial Intelligence" },
  { slug: "mobility", name: "智慧移動", en: "Smart Mobility" },
  { slug: "living", name: "智慧生活", en: "Smart Living" },
  { slug: "rd-notes", name: "技術研究筆記", en: "R&D Notes" },
  { slug: "trends", name: "科技產業趨勢", en: "Tech Trends" },
];

export const ARTICLE_STATUSES = [
  { value: "draft", label: "草稿" },
  { value: "published", label: "發布中" },
  { value: "unlisted", label: "已下架" },
] as const;

export type ArticleStatus = (typeof ARTICLE_STATUSES)[number]["value"];

export function articleStatusLabel(value?: string | null) {
  return ARTICLE_STATUSES.find((s) => s.value === value)?.label ?? "草稿";
}

// 網址代稱：小寫英文、數字和連字號
export function isValidSlug(value: string) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 80;
}
