import { statusInfo } from "@/lib/workplace-story-options";

export default function StoryStatusBadge({ status }: { status?: string | null }) {
  const s = statusInfo(status);
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${s.badge}`}>{s.label}</span>;
}
