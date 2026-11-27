"use client";

import { Clock, RefreshCw } from "lucide-react";

function fmtClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit", hour12: false });
}

/**
 * 桌機底部置中的玻璃 dock：左側更新時間與重新整理，右側放時間軸或圖例（children）。
 */
export default function BottomDock({
  updatedAt,
  onRefresh,
  refreshing,
  children,
}: {
  updatedAt: string;
  onRefresh: () => void;
  refreshing: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="glass hud pointer-events-auto flex max-w-full items-center gap-4 px-4 py-2.5">
      <div className="flex shrink-0 items-center gap-2.5">
        <Clock size={15} strokeWidth={1.75} className="text-accent" />
        <div className="leading-tight">
          <div className="text-[10px] uppercase tracking-wider text-gray-400">更新於</div>
          <div className="num text-sm font-semibold text-gray-100">{fmtClock(updatedAt)}</div>
        </div>
        <button
          onClick={onRefresh}
          disabled={refreshing}
          aria-label="重新整理"
          title="重新整理"
          className="grid h-8 w-8 place-items-center rounded-lg text-gray-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
        >
          <RefreshCw size={15} strokeWidth={1.75} className={refreshing ? "animate-spin" : ""} />
        </button>
      </div>
      <div className="h-8 w-px shrink-0 bg-white/10" />
      <div className="flex min-w-0 items-center gap-4">{children}</div>
    </div>
  );
}
