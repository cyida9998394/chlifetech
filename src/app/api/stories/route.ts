import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { WorkplaceStoryModel } from "@/models/workplace-story";
import {
  checkFormTicket,
  hashEditToken,
  newEditToken,
  nextStoryNo,
  sourceHash,
  takeRateLimit,
  validateStoryInput,
} from "@/lib/workplace-stories";
import { CONSENT_TEXT, CONSENT_VERSION } from "@/lib/workplace-story-options";

const MAX_BODY_BYTES = 20_000;

// 職場鬼故事匿名投稿：不需要登入，不收姓名／Email／IP
// 防垃圾：隱藏欄位陷阱、伺服器簽章的開啟時間（太快送出擋下）、來源雜湊的速率限制
export async function POST(request: NextRequest) {
  const raw = await request.text().catch(() => "");
  if (!raw || raw.length > MAX_BODY_BYTES) return NextResponse.json({ error: "送出的內容格式不正確。" }, { status: 400 });
  let body: Record<string, unknown>;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
    body = parsed;
  } catch {
    return NextResponse.json({ error: "送出的內容格式不正確。" }, { status: 400 });
  }

  // 隱藏欄位有值 = 機器人；假裝成功，不存資料
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return NextResponse.json({ ok: true, storyNo: 0, editToken: "" });
  }

  const ticket = checkFormTicket(body.ticket);
  if (ticket === "too-fast") return NextResponse.json({ error: "送出得太快了，請稍等幾秒再送出。" }, { status: 400 });
  if (ticket === "invalid") return NextResponse.json({ error: "頁面已過期，請重新整理後再送出（內容記得先複製）。" }, { status: 400 });

  if (body.consent !== true) return NextResponse.json({ error: "請勾選匿名改編授權後再送出。" }, { status: 400 });

  const input = validateStoryInput(body);
  if (!input.ok) return NextResponse.json({ error: input.message }, { status: 400 });

  if (!(await takeRateLimit(sourceHash(request.headers), "submit"))) {
    return NextResponse.json({ error: "投稿太頻繁了，請過一段時間再試。" }, { status: 429 });
  }

  await connectDB();
  const editToken = newEditToken();
  const now = new Date();
  const story = await WorkplaceStoryModel.create({
    storyNo: await nextStoryNo(),
    industry: input.data.industry,
    industryOther: input.data.industryOther,
    storyContent: input.data.storyContent,
    consentAccepted: true,
    consentVersion: CONSENT_VERSION,
    consentText: CONSENT_TEXT,
    consentAcceptedAt: now,
    status: "pending",
    editTokenHash: hashEditToken(editToken),
  });

  return NextResponse.json({ ok: true, storyNo: story.storyNo, editToken });
}
