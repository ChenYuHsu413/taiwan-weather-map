"use client";

import { useEffect, useState } from "react";
import { Clock, RefreshCw } from "lucide-react";

function fmtClock(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("zh-TW", { hour: "2-digit", minute: "2-digit", hour12: false });
}

/** 下次自動更新倒數 mm:ss（自帶每秒計時，不讓整頁每秒重繪）。 */
export function Countdown({ target }: { target: number | null }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (target === null) return <span className="num">--:--</span>;
  const left = Math.max(0, Math.round((target - now) / 1000));
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return <span className="num">{`${mm}:${ss}`}</span>;
}

/**
 * 桌機底部置中的玻璃 dock：左側更新時間與重新整理，右側放時間軸或圖例（children）。
 */
export default function BottomDock({
  updatedAt,
  nextUpdateAt,
  onRefresh,
  refreshing,
  error,
  children,
}: {
  updatedAt: string;
  nextUpdateAt: number | null;
  onRefresh: () => void;
  refreshing: boolean;
  error: string | null;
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
        <div className="leading-tight">
          <div className="text-[10px] uppercase tracking-wider text-gray-400">下次更新</div>
          <div className={`text-sm font-semibold ${error ? "text-amber-300" : "text-accent"}`} title={error ?? undefined}>
            {refreshing ? <span className="text-gray-300">更新中…</span> : <Countdown target={nextUpdateAt} />}
          </div>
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
