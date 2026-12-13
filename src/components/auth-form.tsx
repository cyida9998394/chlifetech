"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import AuthShell from "@/components/auth-shell";
import PasswordStrength from "@/components/password-strength";
import PasswordInput from "@/components/password-input";
import { passwordError } from "@/lib/password-policy";

type Mode = "login" | "register";

export const RESEND_COOLDOWN_SECONDS = 60;

const copy = {
  login: {
    cardEyebrow: "SIGN IN",
    title: "會員登入",
    submit: "登入",
    loading: "登入中",
    endpoint: "/api/auth/login",
    switchText: "還沒有帳號？",
    switchLabel: "立即註冊",
    switchHref: "/register",
  },
  register: {
    cardEyebrow: "SIGN UP",
    title: "建立帳號",
    submit: "下一步",
    loading: "寄送中",
    endpoint: "/api/auth/register",
    switchText: "已經有帳號了？",
    switchLabel: "前往登入",
    switchHref: "/login",
  },
};

export const inputClass =
  "m-field rounded-xl border border-line bg-white/90 px-4 py-2.5 text-ink outline-none transition-colors focus:border-ink";
export const labelClass = "flex flex-col gap-1.5 text-sm font-medium text-ink/80";
export const buttonClass =
  "m-press m-shine mt-2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-ink/85 disabled:opacity-60";

// 必填欄位的紅色星號，放在欄位名稱後面；表單上方用 RequiredNote 說明
export function RequiredMark() {
  return (
    <span className="ml-0.5 text-red-500" aria-hidden="true">
      *
    </span>
  );
}

export function RequiredNote() {
  return (
    <p className="mt-2 text-xs text-ink/50">
      <span className="text-red-500">*</span> 為必填欄位
    </p>
  );
}

export async function postJSON(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

export default function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  // 註冊：填資料 → 確認資料 → 輸入驗證碼；登入只會用到 form
  const [step, setStep] = useState<"form" | "confirm" | "verify">("form");
  const [showPassword, setShowPassword] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const t = copy[mode];

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function run(action: () => Promise<void>) {
    setLoading(true);
    setError("");
    setNotice("");
    try {
      await action();
    } catch {
      setError("網路異常，請稍後再試。");
    }
    setLoading(false);
  }

  // 登入後回到原本的頁面（例如按「加入購物車」時被導來登入），只接受站內路徑
  function finishLogin() {
    const next = new URLSearchParams(window.location.search).get("next") ?? "";
    const safe = next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/";
    router.push(safe);
    router.refresh();
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (mode === "register") {
      const weakPassword = passwordError(password);
      if (weakPassword) {
        setError(weakPassword);
        return;
      }
      // 註冊先讓會員確認一次資料，按下確認才真的寄驗證碼
      setError("");
      setShowPassword(false);
      setStep("confirm");
      return;
    }
    run(async () => {
      const { ok, data } = await postJSON(t.endpoint, { email, password });
      if (!ok) {
        setError(data.error ?? "發生錯誤，請稍後再試。");
        return;
      }
      finishLogin();
    });
  }

  function handleConfirm() {
    run(async () => {
      const { ok, data } = await postJSON(t.endpoint, { name, nickname, email, password });
      if (!ok) {
        // 例如 Email 已註冊過：回到填寫畫面讓會員修改
        setStep("form");
        setError(data.error ?? "發生錯誤，請稍後再試。");
        return;
      }
      setStep("verify");
      setCooldown(RESEND_COOLDOWN_SECONDS);
    });
  }

  function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    run(async () => {
      const { ok, data } = await postJSON("/api/auth/register/verify", { email, code });
      if (!ok) {
        setError(data.error ?? "驗證失敗，請稍後再試。");
        return;
      }
      finishLogin();
    });
  }

  function handleResend() {
    run(async () => {
      const { ok, data } = await postJSON("/api/auth/register/resend", { email });
      if (!ok) {
        setError(data.error ?? "寄送失敗，請稍後再試。");
        return;
      }
      setCode("");
      setNotice("新的驗證碼已寄出。");
      setCooldown(RESEND_COOLDOWN_SECONDS);
    });
  }

  if (step === "verify") {
    return (
      <AuthShell>
        <p className="text-xs font-medium tracking-[0.3em] text-ink/40">VERIFY</p>
        <h1 className="mt-3 text-2xl font-black text-ink">驗證 Email</h1>
        <p className="mt-3 text-sm text-ink/60">
          驗證碼已寄到 <span className="font-medium text-ink">{email}</span>，請在 10 分鐘內輸入。
        </p>
        <form onSubmit={handleVerify} className="mt-8 flex flex-col gap-4">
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
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
          {notice && <p className="text-sm text-green-700">{notice}</p>}
          <button type="submit" disabled={loading} className={buttonClass}>
            {loading ? "驗證中" : "完成註冊"}
          </button>
        </form>
        <div className="mt-6 flex items-center justify-between text-sm text-ink/60">
          <button
            type="button"
            onClick={() => {
              setStep("form");
              setError("");
              setNotice("");
            }}
            className="underline underline-offset-4 hover:text-ink"
          >
            修改註冊資料
          </button>
          <button
            type="button"
            onClick={handleResend}
            disabled={loading || cooldown > 0}
            className="font-medium text-ink underline underline-offset-4 disabled:text-ink/40 disabled:no-underline"
          >
            {cooldown > 0 ? `${cooldown} 秒後可重新寄送` : "重新寄送驗證碼"}
          </button>
        </div>
      </AuthShell>
    );
  }

  if (step === "confirm") {
    const rows = [
      { label: "姓名", value: name },
      { label: "暱稱", value: nickname.trim() || name.trim().slice(0, 30), hint: nickname.trim() ? undefined : "未填寫，將使用姓名" },
      { label: "Email", value: email, hint: "驗證碼會寄到這個信箱，請確認是否正確" },
    ];
    return (
      <AuthShell>
        <p className="text-xs font-medium tracking-[0.3em] text-ink/40">CONFIRM</p>
        <h1 className="mt-3 text-2xl font-black text-ink">確認註冊資料</h1>
        <p className="mt-3 text-sm text-ink/60">請確認以下資料是否正確，確認後我們會寄送驗證碼到您的信箱。</p>
        <dl className="mt-8 divide-y divide-line rounded-xl border border-line bg-white/90">
          {rows.map((row) => (
            <div key={row.label} className="px-4 py-3">
              <dt className="text-xs text-ink/50">{row.label}</dt>
              <dd className="mt-0.5 break-all font-medium text-ink">{row.value}</dd>
              {row.hint && <dd className="mt-1 text-xs text-brand">{row.hint}</dd>}
            </div>
          ))}
          <div className="flex items-end justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <dt className="text-xs text-ink/50">密碼</dt>
              <dd className="mt-0.5 break-all font-medium text-ink">
                {showPassword ? password : "•".repeat(password.length)}
              </dd>
            </div>
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="shrink-0 text-xs text-ink/60 underline underline-offset-4 hover:text-ink"
            >
              {showPassword ? "隱藏" : "顯示"}
            </button>
          </div>
        </dl>
        {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
        <div className="mt-6 flex flex-col gap-3">
          <button type="button" onClick={handleConfirm} disabled={loading} className={buttonClass}>
            {loading ? "寄送中" : "確認無誤，寄送驗證碼"}
          </button>
          <button
            type="button"
            onClick={() => {
              setStep("form");
              setError("");
            }}
            disabled={loading}
            className="rounded-full border border-line px-5 py-3 text-sm font-medium text-ink transition-colors hover:border-ink disabled:opacity-60"
          >
            返回修改
          </button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <p className="text-xs font-medium tracking-[0.3em] text-ink/40">{t.cardEyebrow}</p>
      <h1 className="mt-3 text-2xl font-black text-ink">{t.title}</h1>
      {mode === "register" && <RequiredNote />}
      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
        {mode === "register" && (
          <>
            <label className={labelClass}>
              <span>
                姓名
                <RequiredMark />
              </span>
              <input
                required
                maxLength={50}
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className={labelClass}>
              <span>
                暱稱
                <span className="ml-1 text-xs font-normal text-ink/40">（選填）</span>
              </span>
              <input
                maxLength={30}
                autoComplete="nickname"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className={inputClass}
              />
              <span className="text-xs font-normal text-ink/50">會顯示在網站上，沒填寫的話會使用姓名</span>
            </label>
          </>
        )}
        <label className={labelClass}>
          <span>
            Email
            {mode === "register" && <RequiredMark />}
          </span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          <span>
            密碼
            {mode === "register" && <RequiredMark />}
          </span>
          <PasswordInput
            required
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
          {mode === "register" && <PasswordStrength password={password} />}
        </label>
        {mode === "login" && (
          <Link
            href="/forgot-password"
            className="-mt-2 self-end text-xs text-ink/60 underline underline-offset-4 hover:text-ink"
          >
            忘記密碼？
          </Link>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={loading} className={buttonClass}>
          {loading ? t.loading : t.submit}
        </button>
      </form>
      <p className="mt-6 text-sm text-ink/60">
        {t.switchText}
        <Link href={t.switchHref} className="ml-1 font-medium text-ink underline underline-offset-4">
          {t.switchLabel}
        </Link>
      </p>
    </AuthShell>
  );
}
