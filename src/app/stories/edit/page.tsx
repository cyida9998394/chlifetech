import type { Metadata } from "next";
import StoryEditor from "@/components/stories/story-editor";
import Ghost from "@/components/stories/ghost";

export const metadata: Metadata = {
  title: "修改我的投稿｜職場鬼故事",
  robots: { index: false, follow: false },
  // 這頁不把網址帶給外部連結
  referrer: "no-referrer",
};

// 投稿者用專屬修改連結修改／撤回自己的投稿
export default function EditStoryPage() {
  return (
    <div className="st-page relative min-h-[calc(100vh-5rem)] overflow-hidden px-4 py-14 sm:px-6">
      <div aria-hidden className="st-grid" />
      <div className="relative mx-auto max-w-3xl">
        <div className="mb-8 flex items-center gap-4">
          <Ghost className="st-ghost w-14" />
          <div>
            <p className="text-xs font-semibold tracking-[0.35em] text-yellow-300">MY STORY</p>
            <h1 className="mt-1 text-2xl font-black text-white sm:text-3xl">修改我的投稿</h1>
          </div>
        </div>
        <div className="m-in rounded-3xl border border-white/10 bg-zinc-900/80 p-6 sm:p-10" data-shown="">
          <StoryEditor />
        </div>
      </div>
    </div>
  );
}
