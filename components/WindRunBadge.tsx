"use client";

// 風場資料型別與來源標籤（不依賴 leaflet，可在 SSR 的 page.tsx 匯入）。

import { TriangleAlert } from "lucide-react";
import type { GfsWindGrid } from "@/lib/gfs-wind";

// /api/wind 回傳 GfsWindGrid 外加快取旗標；直接讀靜態檔時旗標為 undefined。
export type WindGrid = GfsWindGrid & { stale?: boolean; fallback?: string };

// 資料代表時刻超過此時數就提示可能過時。
const STALE_WARN_HOURS = 12;

export function isWindGrid(json: unknown): json is WindGrid {
  const j = json as Partial<WindGrid> | null;
  return !!j && !!j.grid && Array.isArray(j.u) && Array.isArray(j.v);
}

/** 資料代表時刻：優先用 validAt，舊版靜態檔沒有就由 run 推算。 */
function windValidTime(g: WindGrid): Date {
  if (g.validAt) return new Date(g.validAt);
  const { date, cycle, forecastHour } = g.run;
  return new Date(
    Date.UTC(
      Number(date.slice(0, 4)),
      Number(date.slice(4, 6)) - 1,
      Number(date.slice(6, 8)),
      Number(cycle) + forecastHour
    )
  );
}

/** 例：「GFS 09/03 06Z +3h」 */
function runLabel(g: WindGrid): string {
  const { date, cycle, forecastHour } = g.run;
  return `GFS ${date.slice(4, 6)}/${date.slice(6, 8)} ${cycle}Z +${forecastHour}h`;
}

function fmtLocal(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("zh-TW", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/** 風場資料來源標籤：GFS run 與更新時間；資料過時會標示。 */
export function WindRunBadge({ grid }: { grid: WindGrid }) {
  const ageHours = (Date.now() - windValidTime(grid).getTime()) / 3600 / 1000;
  const outdated = ageHours > STALE_WARN_HOURS;
  return (
    <div
      className={`num whitespace-nowrap text-[11px] ${outdated ? "text-amber-200" : "text-gray-400"}`}
      title={`資料時刻 ${fmtLocal(windValidTime(grid).toISOString())}`}
    >
      <span className="font-semibold text-gray-100">{runLabel(grid)}</span>
      <span className="ml-2">更新 {fmtLocal(grid.fetchedAt)}</span>
      {grid.stale && <span className="ml-2 text-amber-300">備援</span>}
      {outdated && (
        <span className="ml-2 inline-flex items-center gap-1">
          <TriangleAlert size={11} strokeWidth={2} />
          風場資料可能過時
        </span>
      )}
    </div>
  );
}
