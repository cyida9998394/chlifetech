import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { WorkplaceStoryModel } from "@/models/workplace-story";
import { hashEditToken, isEditTokenShape, sourceHash, takeRateLimit, validateStoryInput } from "@/lib/workplace-stories";
import { statusInfo } from "@/lib/workplace-story-options";

const MAX_BODY_BYTES = 20_000;

// 投稿者用「修改連結」的密鑰讀取、修改、撤回自己的投稿
// 只有「待審核」時可以修改或撤回；只回傳投稿者自己寫的內容，不回傳後台備註
export async function POST(request: NextRequest) {
  const raw = await request.text().catch(() => "");
  if (!raw || raw.length > MAX_BODY_BYTES) return NextResponse.json({ error: "格式不正確。" }, { status: 400 });
  let body: Record<string, unknown>;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
    body = parsed;
  } catch {
    return NextResponse.json({ error: "格式不正確。" }, { status: 400 });
  }

  if (!(await takeRateLimit(sourceHash(request.headers), "edit"))) {
    return NextResponse.json({ error: "操作太頻繁了，請過一段時間再試。" }, { status: 429 });
  }
  if (!isEditTokenShape(body.token)) return NextResponse.json({ error: "修改連結不正確或已失效。" }, { status: 404 });

  await connectDB();
  const story = await WorkplaceStoryModel.findOne({ editTokenHash: hashEditToken(body.token) });
  if (!story) return NextResponse.json({ error: "修改連結不正確，或這篇投稿已經被刪除。" }, { status: 404 });

  const editable = story.status === "pending";
  const view = () => ({
    storyNo: story.storyNo,
    industry: story.industry ?? "",
    industryOther: story.industryOther ?? "",
    storyContent: story.storyContent,
    statusLabel: statusInfo(story.status).label,
    editable,
    createdAt: story.createdAt,
    editedAt: story.editedAt ?? null,
  });

  const action = body.action;
  if (action === "get") return NextResponse.json({ ok: true, story: view() });

  if (!editable) {
    return NextResponse.json({ error: `這篇投稿目前是「${statusInfo(story.status).label}」，已經不能修改或撤回。` }, { status: 409 });
  }

  if (action === "update") {
    const input = validateStoryInput(body);
    if (!input.ok) return NextResponse.json({ error: input.message }, { status: 400 });
    story.industry = input.data.industry;
    story.industryOther = input.data.industryOther;
    story.storyContent = input.data.storyContent;
    story.editedAt = new Date();
    // 修改過的內容要重新審核才會公開
    if (story.isPublic) {
      story.isPublic = false;
      story.publicContent = "";
    }
    await story.save();
    return NextResponse.json({ ok: true, story: view() });
  }

  if (action === "withdraw") {
    await story.deleteOne();
    return NextResponse.json({ ok: true, withdrawn: true });
  }

  return NextResponse.json({ error: "不支援的操作。" }, { status: 400 });
}
