"use client";

import { useEffect, useState } from "react";
import type { StationProperties } from "@/lib/types";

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
      <path d={d} fill="none" stroke="#fb923c" strokeWidth={1.5} />
      <text x={padX} y={9} fontSize={9} fill="#9ca3af">
        最高 {vMax.toFixed(1)}° · 最低 {vMin.toFixed(1)}°
      </text>
      <text x={padX} y={CHART_H - 2} fontSize={9} fill="#6b7280">
        {fmtHour(t0)}
      </text>
      <text x={CHART_W - padX} y={CHART_H - 2} fontSize={9} fill="#6b7280" textAnchor="end">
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

function Row({
  label,
  value,
  unit,
}: {
  label: string;
  value: number | string | null;
  unit?: string;
}) {
  return (
    <div className="flex justify-between gap-4 text-xs">
      <span className="text-gray-400">{label}</span>
      <span className="font-medium text-gray-100">
        {value === null || value === undefined || value === ""
          ? "—"
          : `${value}${unit ?? ""}`}
      </span>
    </div>
  );
}

export default function WeatherStationPopup({ p }: { p: StationProperties }) {
  return (
    <div className="min-w-[190px] space-y-1.5">
      <div>
        <div className="text-sm font-bold text-white">{p.stationName}</div>
        <div className="text-[11px] text-gray-400">
          {[p.county, p.town].filter(Boolean).join(" / ") || "—"}
        </div>
        <div className="text-[11px] text-gray-500">
          觀測 {fmtTime(p.observedAt)}
        </div>
      </div>
      <div className="space-y-1 border-t border-white/10 pt-1.5">
        <Row label="氣溫" value={p.temperature} unit=" °C" />
        <Row label="相對濕度" value={p.humidity} unit=" %" />
        <Row label="測站氣壓" value={p.pressure} unit=" hPa" />
        <Row label="風速" value={p.windSpeed} unit=" m/s" />
        <Row label="風向" value={p.windDirection} unit="°" />
        <Row label="最大瞬間風" value={p.gustSpeed} unit=" m/s" />
        <Row label="雨量" value={p.precipitation} unit=" mm" />
        {p.uvi !== null && <Row label="紫外線指數" value={p.uvi} />}
        {p.weather && <Row label="天氣現象" value={p.weather} />}
      </div>
      <TempHistory stationId={p.stationId} />
    </div>
  );
}
