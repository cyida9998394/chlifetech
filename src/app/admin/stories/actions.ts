"use server";

import { isValidObjectId } from "mongoose";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { cleanText } from "@/lib/workplace-stories";
import { cleanupStory } from "@/lib/story-cleanup";
import {
  EPISODE_MAX_LENGTH,
  NOTE_MAX_LENGTH,
  REJECTED_RETENTION_DAYS,
  STORY_MAX_LENGTH,
  isStoryStatus,
  isYoutubeUrl,
} from "@/lib/workplace-story-options";
import { WorkplaceStoryModel } from "@/models/workplace-story";

export type StoryActionResult = { ok: boolean; message: string };

// 後台：儲存投稿的狀態、公開設定、備註、集數、影片連結（只有管理員可以執行）
export async function saveStory(_prev: StoryActionResult | null, formData: FormData): Promise<StoryActionResult> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!isValidObjectId(id)) return { ok: false, message: "找不到這篇投稿。" };

  const status = String(formData.get("status") ?? "");
  if (!isStoryStatus(status)) return { ok: false, message: "投稿狀態不正確。" };
  const adminNotes = cleanText(formData.get("adminNotes") ?? "") ?? "";
  const episodeNumber = cleanText(formData.get("episodeNumber") ?? "") ?? "";
  const youtubeUrl = cleanText(formData.get("youtubeUrl") ?? "") ?? "";
  const wantPublic = formData.get("isPublic") === "on";
  // 公開版也自動遮髒話、藏個資（避免公開時漏掉）
  const publicRaw = cleanText(formData.get("publicContent") ?? "") ?? "";
  const publicContent = publicRaw ? cleanupStory(publicRaw).text : "";

  if (adminNotes.length > NOTE_MAX_LENGTH) return { ok: false, message: `管理員備註最多 ${NOTE_MAX_LENGTH} 個字。` };
  if (episodeNumber.length > EPISODE_MAX_LENGTH) return { ok: false, message: `影片集數最多 ${EPISODE_MAX_LENGTH} 個字。` };
  if (youtubeUrl && !isYoutubeUrl(youtubeUrl)) return { ok: false, message: "YouTube 連結要是 https://www.youtube.com/… 或 https://youtu.be/… 的網址。" };
  if (wantPublic && status === "rejected") return { ok: false, message: "「不採用」的投稿不能公開展示。" };
  if (wantPublic && !publicContent) return { ok: false, message: "要公開展示，請填寫公開版內容。" };
  if (publicContent.length > STORY_MAX_LENGTH) return { ok: false, message: `公開版內容最多 ${STORY_MAX_LENGTH} 個字。` };

  await connectDB();
  const story = await WorkplaceStoryModel.findById(id);
  if (!story) return { ok: false, message: "找不到這篇投稿，可能已被刪除。" };

  // 狀態改成「不採用」才開始倒數自動刪除；改回其他狀態就取消
  if (status === "rejected" && story.status !== "rejected") {
    story.purgeAt = new Date(Date.now() + REJECTED_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  } else if (status !== "rejected") {
    story.purgeAt = undefined;
  }
  if (wantPublic && !story.isPublic) story.publishedAt = new Date();
  story.status = status;
  story.adminNotes = adminNotes;
  story.episodeNumber = episodeNumber;
  story.youtubeUrl = youtubeUrl;
  story.isPublic = wantPublic;
  story.publicContent = publicContent;
  story.updatedBy = admin.nickname;
  await story.save();

  revalidatePath("/admin/stories");
  revalidatePath("/stories");
  return { ok: true, message: "已儲存。" };
}

// 刪除投稿（前端會先二次確認）
export async function deleteStory(id: string): Promise<StoryActionResult> {
  await requireAdmin();
  if (typeof id !== "string" || !isValidObjectId(id)) return { ok: false, message: "找不到這篇投稿。" };
  await connectDB();
  const res = await WorkplaceStoryModel.deleteOne({ _id: id });
  if (res.deletedCount === 0) return { ok: false, message: "找不到這篇投稿，可能已被刪除。" };
  revalidatePath("/admin/stories");
  revalidatePath("/stories");
  return { ok: true, message: "已刪除。" };
}
