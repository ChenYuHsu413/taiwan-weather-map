"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown, CircleCheck, TriangleAlert, X } from "lucide-react";

interface Warning {
  id: string;
  event: string;
  headline: string;
  effective: string | null;
  expires: string | null;
  updated: string | null;
  capUrl: string | null;
}

interface WarningsResponse {
  success: boolean;
  count?: number;
  warnings?: Warning[];
  stale?: boolean;
  error?: string;
}

// 燈號等級（高到低）。特報內文常帶「（黃色燈號）」等字樣，無燈號者歸為一般特報。
const LEVELS = [
  { re: /紫色?燈號|紫燈/, color: "#c084fc", label: "紫燈" },
  { re: /紅色?燈號|紅燈/, color: "#f87171", label: "紅燈" },
  { re: /橙色?燈號|橙燈|橘色?燈號/, color: "#fb923c", label: "橙燈" },
  { re: /黃色?燈號|黃燈/, color: "#facc15", label: "黃燈" },
] as const;
const DEFAULT_LEVEL = { color: "#fbbf24", label: "" };

function levelOf(w: Warning): number {
  const text = `${w.event} ${w.headline}`;
  const i = LEVELS.findIndex((l) => l.re.test(text));
  return i === -1 ? LEVELS.length : i;
}

function levelStyle(level: number): { color: string; label: string } {
  return LEVELS[level] ?? DEFAULT_LEVEL;
}

function fmtExpires(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("zh-TW", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/**
 * 天氣特報 pill：依最高燈號上色，顯示類型與數量；點擊往下展開完整內容。
 * 桌機展開面板往左（台灣海峽側）延伸，不遮住北台灣；手機置中。
 */
export default function WarningBanner() {
  const [warnings, setWarnings] = useState<Warning[]>([]);
  const [stale, setStale] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [open, setOpen] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/warnings", { cache: "no-store" });
      const json = (await res.json()) as WarningsResponse;
      if (json.success) {
        setWarnings(json.warnings ?? []);
        setStale(Boolean(json.stale));
      }
    } catch {
      // 特報是輔助資訊，抓不到就靜默略過，不影響主地圖。
    } finally {
      setLoaded(true);
    }
  }, []);

  // 桌機預設收合，避免遮住地圖；手機維持展開。
  useEffect(() => {
    if (window.matchMedia("(min-width: 768px)").matches) setOpen(false);
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 10 * 60 * 1000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (!loaded) return null;

  const hasWarnings = warnings.length > 0;
  const top = hasWarnings ? Math.min(...warnings.map(levelOf)) : LEVELS.length;
  const topStyle = levelStyle(top);
  const eventTypes = Array.from(new Set(warnings.map((w) => w.event).filter(Boolean)));

  if (!hasWarnings) {
    return (
      <div className="glass pointer-events-auto flex items-center gap-2 !rounded-full px-3.5 py-1.5 text-sm text-gray-300">
        <CircleCheck size={15} strokeWidth={2} className="text-emerald-300" />
        {stale ? "特報來源暫時無法連線" : "目前無生效中的天氣特報"}
      </div>
    );
  }

  return (
    <div className="pointer-events-auto relative flex flex-col items-center">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="glass flex max-w-[92vw] items-center gap-2 !rounded-full py-1.5 pl-3 pr-2.5 text-sm text-white transition hover:bg-slate-900/70"
        style={{ borderColor: `color-mix(in srgb, ${topStyle.color} 55%, transparent)` }}
      >
        <TriangleAlert size={15} strokeWidth={2} style={{ color: topStyle.color }} className="shrink-0" />
        <span className="shrink-0 font-semibold">天氣特報</span>
        <span className="num shrink-0 font-semibold" style={{ color: topStyle.color }}>
          {warnings.length}
        </span>
        <span className="flex min-w-0 items-center gap-1 overflow-hidden">
          {eventTypes.slice(0, 3).map((e) => (
            <span key={e} className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[11px] text-gray-200">
              {e}
            </span>
          ))}
          {eventTypes.length > 3 && (
            <span className="num shrink-0 text-[11px] text-gray-400">+{eventTypes.length - 3}</span>
          )}
        </span>
        <ChevronDown
          size={15}
          strokeWidth={2}
          className={`shrink-0 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="glass absolute top-full mt-2 w-[92vw] max-md:left-1/2 max-md:-translate-x-1/2 md:right-1/2 md:w-[clamp(260px,calc(50vw-340px),400px)] md:-translate-x-5">
          <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
            <span className="text-[11px] text-gray-400">來源：NCDR CAP · 中央氣象署</span>
            <button
              onClick={() => setOpen(false)}
              className="rounded p-0.5 text-gray-400 hover:bg-white/10 hover:text-white"
              aria-label="關閉特報"
            >
              <X size={14} strokeWidth={2} />
            </button>
          </div>
          {/* 手機限制高度，展開時仍停在北台灣上方；內容可捲動。 */}
          <div className="max-h-[18vh] space-y-1.5 overflow-y-auto p-2 md:max-h-[min(50vh,320px)]">
            {stale && (
              <div className="rounded-md bg-amber-500/10 px-2 py-1 text-[12px] text-amber-300">
                特報來源暫時無法連線，顯示資料庫中的最後狀態。
              </div>
            )}
            {warnings.map((w) => {
              const st = levelStyle(levelOf(w));
              return (
                <div
                  key={w.id}
                  className="rounded-lg border-l-2 bg-white/[0.04] px-2.5 py-1.5"
                  style={{ borderLeftColor: st.color }}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] font-semibold" style={{ color: st.color }}>
                      {w.event || "特報"}
                    </span>
                    {st.label && <span className="text-[10px] text-gray-400">{st.label}</span>}
                    {w.expires && (
                      <span className="num ml-auto text-[10px] text-gray-400">
                        至 {fmtExpires(w.expires)}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[12px] leading-relaxed text-gray-200">{w.headline}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
