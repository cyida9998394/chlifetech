"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { connectDB } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { MAX_NAME_LENGTH, MAX_NICKNAME_LENGTH } from "@/lib/auth-input";
import { passwordError } from "@/lib/password-policy";
import { UserModel } from "@/models/user";
import { PasswordChangeModel } from "@/models/password-change";
import {
  MAX_ATTEMPTS,
  RESEND_COOLDOWN_SECONDS,
  codeExpiry,
  codeMatches,
  generateCode,
  hashCode,
  sendPasswordChangeEmail,
} from "@/lib/verification";
import {
  CONTACT_METHODS,
  MAX_CONTACT_LENGTH,
  MAX_MESSAGE_LENGTH,
  findCategory,
} from "@/lib/message-limits";
import { isValidObjectId } from "mongoose";
import { MessageModel, moveLegacyReply } from "@/models/message";
import { MAX_REPLIES } from "@/lib/message-thread";
import { cleanShippingInfo } from "@/lib/order-options";

// 防止洗版：一小時內最多留幾則
const MAX_MESSAGES_PER_HOUR = 5;

// cooldown：修改密碼寄驗證碼時，告訴畫面還要幾秒才能重新寄送
export type ActionResult = { ok: boolean; message: string; cooldown?: number };

// 會員只能改自己的姓名和暱稱，Email 和身份不開放修改
export async function updateProfile(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const me = await requireUser();
  const name = String(formData.get("name") ?? "").trim();
  // 暱稱選填，沒填就用姓名（和註冊時一樣）
  const nickname = String(formData.get("nickname") ?? "").trim() || name.slice(0, MAX_NICKNAME_LENGTH);

  if (!name || name.length > MAX_NAME_LENGTH) return { ok: false, message: "請輸入姓名。" };
  if (nickname.length > MAX_NICKNAME_LENGTH) {
    return { ok: false, message: `暱稱最多 ${MAX_NICKNAME_LENGTH} 個字。` };
  }

  await connectDB();
  await UserModel.findByIdAndUpdate(me.id, { name, nickname });

  revalidatePath("/account", "layout");
  return { ok: true, message: "已儲存。" };
}

// 修改密碼分三步：確認身分並寄驗證碼 → 驗證碼確認 → 設定新密碼
// 第一步（重新寄送也是這支）：
// - "password"：目前密碼正確才寄驗證碼到會員信箱
// - "email"：會員忘記目前密碼，直接寄驗證碼；和沒登入時的「忘記密碼」一樣，靠信箱驗證確認身分
export async function requestPasswordChangeCode(
  mode: "password" | "email",
  current = "",
): Promise<ActionResult> {
  const me = await requireUser();

  await connectDB();
  const user = await UserModel.findById(me.id);
  if (!user) return { ok: false, message: "找不到這個帳號。" };
  if (mode !== "email" && !(await bcrypt.compare(current, user.passwordHash))) {
    return { ok: false, message: "目前的密碼不正確。" };
  }

  const existing = await PasswordChangeModel.findOne({ userId: me.id });
  if (existing) {
    const waitSeconds = Math.ceil(
      RESEND_COOLDOWN_SECONDS - (Date.now() - existing.lastSentAt.getTime()) / 1000,
    );
    // 剛寄過而且還沒過期（例如重新整理頁面後又按寄送）：不重寄，直接讓會員輸入信裡那組驗證碼
    if (waitSeconds > 0 && existing.expiresAt.getTime() > Date.now()) {
      return {
        ok: true,
        message: `驗證碼剛剛已寄到 ${user.email}，請輸入信中的驗證碼。`,
        cooldown: waitSeconds,
      };
    }
  }

  const code = generateCode();
  await PasswordChangeModel.findOneAndUpdate(
    { userId: me.id },
    {
      userId: me.id,
      codeHash: hashCode(code),
      attempts: 0,
      verified: false,
      lastSentAt: new Date(),
      expiresAt: codeExpiry(),
    },
    { upsert: true },
  );
  await sendPasswordChangeEmail(user.email, code);
  return { ok: true, message: `驗證碼已寄到 ${user.email}。`, cooldown: RESEND_COOLDOWN_SECONDS };
}

// 第二步：驗證碼正確後，給會員 10 分鐘設定新密碼
export async function verifyPasswordChangeCode(code: string): Promise<ActionResult> {
  const me = await requireUser();
  if (!/^\d{6}$/.test(code)) return { ok: false, message: "請輸入 6 位數驗證碼。" };

  await connectDB();
  const record = await PasswordChangeModel.findOne({ userId: me.id });
  if (!record || record.expiresAt.getTime() < Date.now()) {
    return { ok: false, message: "驗證碼錯誤或已過期，請重新寄送驗證碼。" };
  }
  if (record.attempts >= MAX_ATTEMPTS) {
    return { ok: false, message: "錯誤次數過多，請重新寄送驗證碼。" };
  }
  if (!codeMatches(code, record.codeHash)) {
    record.attempts += 1;
    await record.save();
    const left = MAX_ATTEMPTS - record.attempts;
    return {
      ok: false,
      message: left > 0 ? `驗證碼錯誤，還可以再試 ${left} 次。` : "錯誤次數過多，請重新寄送驗證碼。",
    };
  }

  record.verified = true;
  record.expiresAt = codeExpiry();
  await record.save();
  return { ok: true, message: "驗證成功，請設定新密碼。" };
}

// 第三步：驗證碼通過才能更新密碼
export async function changePassword(next: string): Promise<ActionResult> {
  const me = await requireUser();

  const weakPassword = passwordError(next);
  if (weakPassword) return { ok: false, message: weakPassword };

  await connectDB();
  const record = await PasswordChangeModel.findOne({ userId: me.id });
  if (!record || !record.verified || record.expiresAt.getTime() < Date.now()) {
    return { ok: false, message: "驗證已過期，請重新開始修改密碼。" };
  }
  const user = await UserModel.findById(me.id);
  if (!user) return { ok: false, message: "找不到這個帳號。" };
  if (await bcrypt.compare(next, user.passwordHash)) {
    return { ok: false, message: "新密碼不能和目前的密碼相同。" };
  }

  user.passwordHash = await bcrypt.hash(next, 12);
  await user.save();
  await record.deleteOne();
  return { ok: true, message: "密碼已更新。" };
}

export async function sendMessage(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const me = await requireUser();
  if (me.role === "admin") return { ok: false, message: "管理者請到後台的「會員留言」查看留言。" };
  const category = findCategory(formData.get("category"));
  const body = String(formData.get("body") ?? "").trim();

  if (!category) return { ok: false, message: "請選擇問題類型。" };
  // 相關訂單（orderId）等訂單功能完成後再接上：要檢查訂單屬於這位會員
  const method = CONTACT_METHODS.find((m) => m.value === formData.get("contactMethod"));
  const contact = String(formData.get("contact") ?? "").trim();

  if (!method) return { ok: false, message: "請選擇聯絡方式。" };
  if (!contact || contact.length > MAX_CONTACT_LENGTH) {
    return { ok: false, message: `請輸入您的${method.label}。` };
  }
  if (method.value === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) {
    return { ok: false, message: "請輸入有效的 Email 地址。" };
  }
  if (method.value === "phone" && !/^[\d\s()+-]{8,20}$/.test(contact)) {
    return { ok: false, message: "請輸入有效的電話號碼。" };
  }
  if (!body || body.length > MAX_MESSAGE_LENGTH) {
    return { ok: false, message: `請輸入留言內容（最多 ${MAX_MESSAGE_LENGTH} 個字）。` };
  }

  await connectDB();
  const recent = await MessageModel.countDocuments({
    userId: me.id,
    createdAt: { $gt: new Date(Date.now() - 60 * 60 * 1000) },
  });
  if (recent >= MAX_MESSAGES_PER_HOUR) {
    return { ok: false, message: "留言次數太多了，請稍後再試。" };
  }

  await MessageModel.create({
    userId: me.id,
    email: me.email,
    nickname: me.nickname,
    category: category.value,
    contactMethod: method.value,
    contact,
    body,
    lastFrom: "member",
    lastActivityAt: new Date(),
  });

  revalidatePath("/account/messages");
  revalidatePath("/admin", "layout");
  return { ok: true, message: "已送出，我們會盡快回覆您。" };
}

// 會員在自己的留言串補充說明，留言會回到「待處理」
export async function replyAsMember(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const me = await requireUser();
  if (me.role === "admin") return { ok: false, message: "管理者請到後台的「會員留言」回覆。" };
  const id = String(formData.get("id") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  if (!isValidObjectId(id)) return { ok: false, message: "找不到這則留言。" };
  if (!body || body.length > MAX_MESSAGE_LENGTH) {
    return { ok: false, message: `請輸入內容（最多 ${MAX_MESSAGE_LENGTH} 個字）。` };
  }

  await connectDB();
  // 只能回覆自己的留言
  const message = await MessageModel.findOne({ _id: id, userId: me.id });
  if (!message) return { ok: false, message: "找不到這則留言。" };
  moveLegacyReply(message);
  if (message.replies.length >= MAX_REPLIES) {
    return { ok: false, message: "這則留言的對話已經太長了，請重新留言。" };
  }

  const now = new Date();
  message.replies.push({ author: "member", authorName: me.nickname, body, createdAt: now });
  message.lastFrom = "member";
  message.lastActivityAt = now;
  await message.save();

  revalidatePath("/account/messages");
  revalidatePath("/admin", "layout");
  return { ok: true, message: "已送出。" };
}

// 會員資料頁：儲存預設收件資料
export async function updateShippingInfo(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const me = await requireUser();
  // 只改收件人和電話；7-11 門市是結帳時用電子地圖選的，不在這裡改
  const { info, error } = cleanShippingInfo({
    recipientName: formData.get("recipientName"),
    phone: formData.get("phone"),
  });
  if (error) return { ok: false, message: error };
  await connectDB();
  await UserModel.updateOne(
    { _id: me.id },
    { $set: { "shippingInfo.recipientName": info.recipientName, "shippingInfo.phone": info.phone } },
  );
  revalidatePath("/account", "layout");
  return { ok: true, message: "已儲存收件資料，結帳時會自動帶入。" };
}
