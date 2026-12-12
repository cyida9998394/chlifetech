"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useState } from "react";
import { resetPolicy, savePolicy } from "@/app/admin/site/actions";
import RichTextEditor from "@/components/admin/rich-text-editor";
import { POLICY_TOKENS, type PolicyKind } from "@/lib/policy-defaults";

// 後台：編輯退換貨政策或隱私權政策
export default function PolicyEditor({
  kind,
  label,
  href,
  initialHtml,
  custom,
  updatedLabel,
}: {
  kind: PolicyKind;
  label: string;
  href: string;
  initialHtml: string;
  // 是否已經改過（沒改過 = 顯示預設內容）
  custom: boolean;
  updatedLabel: string;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(savePolicy, null);
  const [resetting, setResetting] = useState(false);
  const [resetMessage, setResetMessage] = useState("");

  async function reset() {
    if (!window.confirm(`確定要把「${label}」還原成預設內容嗎？你改過的內容會被刪除。`)) return;
    setResetting(true);
    const res = await resetPolicy(kind);
    setResetting(false);
    setResetMessage(res.message);
    if (res.ok) router.refresh();
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => formAction(formData));
      }}
      className="flex flex-col gap-4 rounded-2xl border border-line bg-white p-6"
    >
      <input type="hidden" name="kind" value={kind} />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-ink">{label}</p>
          <p className="mt-1 text-xs text-ink/50">
            {custom ? `已修改過・最後更新 ${updatedLabel}` : "目前是預設內容"}・
            <Link href={href} target="_blank" className="text-brand-navy underline underline-offset-2">
              看前台頁面 ↗
            </Link>
          </p>
        </div>
        {custom && (
          <button type="button" onClick={reset} disabled={resetting} className="text-xs text-ink/50 underline underline-offset-4 hover:text-red-600">
            {resetting ? "還原中⋯" : "還原成預設內容"}
          </button>
        )}
      </div>
      <div className="rounded-xl bg-brand-soft/50 px-4 py-3 text-xs leading-relaxed text-ink/65">
        內文裡可以直接打這些代號，前台會自動換成「公司與聯絡資料」填的內容（還沒填的會顯示黃色「請填寫」）：
        <span className="mt-1.5 flex flex-wrap gap-1.5">
          {POLICY_TOKENS.map((t) => (
            <code key={t} className="rounded bg-white px-1.5 py-0.5 text-[11px] text-brand-navy select-all">{`{${t}}`}</code>
          ))}
        </span>
      </div>
      <RichTextEditor key={initialHtml} name="html" initialHtml={initialHtml} placeholder={`${label}內容`} />
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-brand-navy px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-navy/85 disabled:opacity-60"
        >
          {pending ? "儲存中⋯" : `儲存${label}`}
        </button>
        {state && <span className={`text-sm ${state.ok ? "text-green-700" : "text-red-600"}`}>{state.message}</span>}
        {resetMessage && <span className="text-sm text-green-700">{resetMessage}</span>}
      </div>
    </form>
  );
}
