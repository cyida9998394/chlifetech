"use client";

import { useEffect, useState } from "react";
import {
  changePassword,
  requestPasswordChangeCode,
  verifyPasswordChangeCode,
  type ActionResult,
} from "@/app/account/actions";
import PasswordStrength from "@/components/password-strength";
import PasswordInput from "@/components/password-input";
import { RESEND_COOLDOWN_SECONDS, RequiredMark } from "@/components/auth-form";
import { ActionMessage, buttonClass, inputClass, labelClass } from "@/components/account/ui";

// 修改密碼分三步：輸入目前密碼 → 輸入信箱收到的驗證碼 → 設定新密碼
type Step = "current" | "code" | "new";

const STEPS: { key: Step; label: string }[] = [
  { key: "current", label: "確認身分" },
  { key: "code", label: "輸入驗證碼" },
  { key: "new", label: "設定新密碼" },
];

export default function PasswordForm({ maskedEmail }: { maskedEmail: string }) {
  const [step, setStep] = useState<Step>("current");
  // 忘記目前密碼時改用 Email 驗證，第一步就不用輸入密碼
  const [viaEmail, setViaEmail] = useState(false);
  const [current, setCurrent] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [pending, setPending] = useState(false);
  const [state, setState] = useState<ActionResult | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function run(action: () => Promise<ActionResult>, onOk?: (result: ActionResult) => void) {
    setPending(true);
    setState(null);
    try {
      const result = await action();
      setState(result);
      if (result.ok) onOk?.(result);
    } catch {
      setState({ ok: false, message: "網路異常，請稍後再試。" });
    }
    setPending(false);
  }

  // 清空欄位回到第一步；keepMessage 用在改好密碼時，保留「密碼已更新」的提示
  function restart(keepMessage = false) {
    setStep("current");
    setViaEmail(false);
    setCurrent("");
    setCode("");
    setPassword("");
    if (!keepMessage) setState(null);
  }

  function sendCode() {
    run(
      () => (viaEmail ? requestPasswordChangeCode("email") : requestPasswordChangeCode("password", current)),
      (result) => {
        setCode("");
        setStep("code");
        setCooldown(result.cooldown ?? RESEND_COOLDOWN_SECONDS);
      },
    );
  }

  const stepIndex = STEPS.findIndex((s) => s.key === step);

  return (
    <div className="flex flex-col gap-6">
      {/* 步驟條：完成的步驟打勾、目前步驟深藍加光暈，步驟之間用線連起來 */}
      <ol className="flex items-start">
        {STEPS.map((s, i) => {
          const done = i < stepIndex;
          const active = i === stepIndex;
          return (
            <li
              key={s.key}
              aria-current={active ? "step" : undefined}
              className="relative flex flex-1 flex-col items-center text-center"
            >
              {i > 0 && (
                <span
                  aria-hidden
                  className={`absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 transition-colors duration-500 ${
                    i <= stepIndex ? "bg-brand" : "bg-line"
                  }`}
                />
              )}
              <span
                className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition-all duration-300 ${
                  done
                    ? "bg-brand text-white"
                    : active
                      ? "bg-brand-navy text-white ring-4 ring-brand-soft"
                      : "border-2 border-line bg-white text-ink/30"
                }`}
              >
                {done ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden>
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                ) : (
                  i + 1
                )}
              </span>
              <span
                className={`mt-2 text-xs ${
                  active ? "font-bold text-brand-navy" : done ? "text-brand" : "text-ink/40"
                }`}
              >
                {s.label}
              </span>
            </li>
          );
        })}
      </ol>

      {step === "current" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendCode();
          }}
          className="flex flex-col gap-5"
        >
          {viaEmail ? (
            <div className="rounded-xl bg-brand-soft px-4 py-3 text-sm text-ink/80">
              驗證碼將寄到您的會員信箱 <span className="font-medium text-brand-navy">{maskedEmail}</span>
              ，驗證成功後即可設定新密碼。
            </div>
          ) : (
            <label className={labelClass}>
              <span>
                目前的密碼
                <RequiredMark />
              </span>
              <PasswordInput
                required
                autoComplete="current-password"
                value={current}
                onChange={(e) => setCurrent(e.target.value)}
                className={inputClass}
              />
              <span className="text-xs font-normal text-ink/50">確認無誤後，我們會寄送驗證碼到您的會員信箱。</span>
            </label>
          )}
          <ActionMessage state={state} />
          {/* 送出按鈕在左、切換驗證方式在右下角；手機放不下時切換按鈕換到下一行靠右 */}
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={pending} className={buttonClass}>
              {pending ? "寄送中" : "寄送驗證碼"}
            </button>
            <button
              type="button"
              onClick={() => {
                setViaEmail((v) => !v);
                setCurrent("");
                setState(null);
              }}
              className="group ml-auto inline-flex w-fit items-center gap-1.5 rounded-full border border-brand/20 bg-brand-soft px-3.5 py-1.5 text-xs font-medium text-brand-navy transition-all hover:border-brand/40 hover:bg-brand hover:text-white hover:shadow-sm"
            >
              {viaEmail ? (
                // 鑰匙：改回用密碼確認
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden>
                  <circle cx="8" cy="15" r="4" />
                  <path d="M10.85 12.15 19 4M17 6l2 2M14.5 8.5l2 2" />
                </svg>
              ) : (
                // 信封：改用 Email 驗證
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden>
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3.5 6.5 8.5 6 8.5-6" />
                </svg>
              )}
              {viaEmail ? "我記得目前的密碼，改用密碼確認" : "忘記目前的密碼？改用 Email 驗證"}
              <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
            </button>
          </div>
        </form>
      )}

      {step === "code" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () => verifyPasswordChangeCode(code),
              () => {
                // 驗證通過後就不需要再留著目前密碼
                setCurrent("");
                setStep("new");
              },
            );
          }}
          className="flex flex-col gap-5"
        >
          <label className={labelClass}>
            <span>
              6 位數驗證碼
              <RequiredMark />
            </span>
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              pattern="\d{6}"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              className={`${inputClass} tracking-[0.5em]`}
            />
            <span className="text-xs font-normal text-ink/50">請在 10 分鐘內輸入。沒收到的話，請看一下垃圾郵件匣。</span>
          </label>
          <ActionMessage state={state} />
          <div className="flex flex-wrap items-center gap-4">
            <button type="submit" disabled={pending} className={buttonClass}>
              {pending ? "驗證中" : "確認驗證碼"}
            </button>
            <button
              type="button"
              onClick={sendCode}
              disabled={pending || cooldown > 0}
              className="text-sm font-medium text-ink underline underline-offset-4 disabled:text-ink/40 disabled:no-underline"
            >
              {cooldown > 0 ? `${cooldown} 秒後可重新寄送` : "重新寄送驗證碼"}
            </button>
          </div>
        </form>
      )}

      {step === "new" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(() => changePassword(password), () => restart(true));
          }}
          className="flex flex-col gap-5"
        >
          <label className={labelClass}>
            <span>
              新密碼
              <RequiredMark />
            </span>
            <PasswordInput
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
            <PasswordStrength password={password} />
          </label>
          <ActionMessage state={state} />
          <button type="submit" disabled={pending} className={buttonClass}>
            {pending ? "更新中" : "更新密碼"}
          </button>
        </form>
      )}

      {step !== "current" && (
        <button
          type="button"
          onClick={() => restart()}
          disabled={pending}
          className="w-fit text-xs text-ink/50 underline underline-offset-4 hover:text-ink"
        >
          取消，重新開始
        </button>
      )}
    </div>
  );
}
