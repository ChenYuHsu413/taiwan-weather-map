"use client";

import { useEffect, useState } from "react";
import {
  CloudRain,
  Compass,
  Droplets,
  Gauge,
  Sun,
  Wind,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { StationProperties } from "@/lib/types";
import { weatherKind } from "@/lib/weather-icons";

interface HistoryRow {
  observedAt: string | null;
  fetchedAt: string;
  temperature: number | null;
}

interface TempPoint {
  t: number;
  v: number;
}

const CHART_W = 190;
const CHART_H = 64;
const DAY_MS = 24 * 3600_000;

/** 取近 24 小時的氣溫點：以觀測時間（缺則抓取時間）為準，同一觀測時刻去重，舊到新排序。 */
function toSeries(rows: HistoryRow[], now: number): TempPoint[] {
  const byTime = new Map<number, number>();
  for (const r of rows) {
    if (r.temperature === null) continue;
    const t = new Date(r.observedAt ?? r.fetchedAt).getTime();
    if (Number.isNaN(t) || now - t > DAY_MS) continue;
    byTime.set(t, Number(r.temperature));
  }
  return Array.from(byTime, ([t, v]) => ({ t, v })).sort((a, b) => a.t - b.t);
}

function fmtHour(t: number): string {
  return new Date(t).toLocaleTimeString("zh-TW", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function TempChart({ points }: { points: TempPoint[] }) {
  const padX = 4;
  const padTop = 12;
  const padBottom = 14;
  const t0 = points[0].t;
  const t1 = points[points.length - 1].t;
  const vs = points.map((p) => p.v);
  const vMin = Math.min(...vs);
  const vMax = Math.max(...vs);
  const vSpan = vMax - vMin || 1;
  const x = (t: number) =>
    padX + ((t - t0) / (t1 - t0 || 1)) * (CHART_W - padX * 2);
  const y = (v: number) =>
    padTop + (1 - (v - vMin) / vSpan) * (CHART_H - padTop - padBottom);
  const d = points
    .map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`)
    .join("");

  return (
    <svg width={CHART_W} height={CHART_H} className="block">
      <path d={d} fill="none" strokeWidth={1.5} style={{ stroke: "var(--accent)" }} />
      <text x={padX} y={9} fontSize={9} fill="#9ca3af" fontFamily="var(--font-mono)">
        最高 {vMax.toFixed(1)}° · 最低 {vMin.toFixed(1)}°
      </text>
      <text x={padX} y={CHART_H - 2} fontSize={9} fill="#6b7280" fontFamily="var(--font-mono)">
        {fmtHour(t0)}
      </text>
      <text x={CHART_W - padX} y={CHART_H - 2} fontSize={9} fill="#6b7280" textAnchor="end" fontFamily="var(--font-mono)">
        {fmtHour(t1)}
      </text>
    </svg>
  );
}

function TempHistory({ stationId }: { stationId: string }) {
  const [state, setState] = useState<
    { status: "loading" } | { status: "error" } | { status: "ok"; points: TempPoint[] }
  >({ status: "loading" });

  useEffect(() => {
    const ctrl = new AbortController();
    setState({ status: "loading" });
    fetch(
      `/api/weather/history?stationId=${encodeURIComponent(stationId)}&limit=144`,
      { signal: ctrl.signal }
    )
      .then((r) => r.json())
      .then((j: { success?: boolean; rows?: HistoryRow[] }) => {
        if (!j.success) throw new Error("history failed");
        setState({ status: "ok", points: toSeries(j.rows ?? [], Date.now()) });
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setState({ status: "error" });
      });
    return () => ctrl.abort();
  }, [stationId]);

  let body: React.ReactNode;
  if (state.status === "loading") body = "載入中…";
  else if (state.status === "error") body = "無法載入歷史資料";
  else if (state.points.length < 2) body = "近 24 小時無足夠資料";
  else body = <TempChart points={state.points} />;

  return (
    <div className="border-t border-white/10 pt-1.5">
      <div className="mb-0.5 text-[11px] text-gray-400">近 24 小時氣溫</div>
      <div
        className="flex items-center justify-center text-[11px] text-gray-500"
        style={{ width: CHART_W, height: CHART_H }}
      >
        {body}
      </div>
    </div>
  );
}

function fmtTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("zh-TW", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

function Cell({
  Icon,
  label,
  value,
  unit,
}: {
  Icon: LucideIcon;
  label: string;
  value: number | string | null;
  unit?: string;
}) {
  return (
    <div className="flex items-center gap-1.5 rounded-md bg-white/[0.04] px-2 py-1">
      <Icon size={13} strokeWidth={1.75} className="shrink-0 text-gray-400" />
      <div className="min-w-0 leading-tight">
        <div className="text-[10px] text-gray-400">{label}</div>
        <div className="num truncate text-xs font-semibold text-gray-100">
          {value === null || value === "" ? "—" : value}
          {value !== null && value !== "" && unit && (
            <span className="ml-0.5 font-normal text-gray-400">{unit}</span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function WeatherStationPopup({ p }: { p: StationProperties }) {
  const wx = weatherKind(p.weather);
  return (
    <div className="w-[206px] space-y-2">
      <div>
        <div className="text-sm font-bold text-white">{p.stationName}</div>
        <div className="text-[11px] text-gray-400">
          {[p.county, p.town].filter(Boolean).join(" / ") || "—"}
          <span className="num ml-1.5 text-gray-500">{fmtTime(p.observedAt)}</span>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-baseline gap-0.5">
          <span className="num text-3xl font-semibold leading-none text-white">
            {p.temperature === null ? "—" : p.temperature.toFixed(1)}
          </span>
          <span className="text-sm text-gray-400">°C</span>
        </div>
        <div className="flex flex-col items-end gap-0.5">
          <wx.Icon size={22} strokeWidth={1.75} color={wx.color} />
          {p.weather && <span className="text-[10px] text-gray-400">{p.weather}</span>}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1">
        <Cell Icon={Droplets} label="濕度" value={p.humidity} unit="%" />
        <Cell Icon={Gauge} label="氣壓" value={p.pressure} unit="hPa" />
        <Cell Icon={Wind} label="風速" value={p.windSpeed} unit="m/s" />
        <Cell Icon={Compass} label="風向" value={p.windDirection} unit="°" />
        <Cell Icon={Zap} label="陣風" value={p.gustSpeed} unit="m/s" />
        <Cell Icon={CloudRain} label="雨量" value={p.precipitation} unit="mm" />
        {p.uvi !== null && <Cell Icon={Sun} label="紫外線" value={p.uvi} />}
      </div>
      <TempHistory stationId={p.stationId} />
    </div>
  );
}
