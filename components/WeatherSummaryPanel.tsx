"use client";

import { useMemo, useState } from "react";
import {
  ChevronUp,
  CloudRain,
  Droplets,
  MapPin,
  RadioTower,
  Thermometer,
  ThermometerSnowflake,
  ThermometerSun,
  Tornado,
  TriangleAlert,
  Wind,
  type LucideIcon,
} from "lucide-react";
import type { LayerKey, Typhoon, WeatherApiResponse } from "@/lib/types";
import Num from "./Num";

type MetricKey =
  | "maxT"
  | "minT"
  | "avgT"
  | "maxRain"
  | "maxWind"
  | "avgHumidity"
  | "stations"
  | "typhoonWind";

interface Metric {
  label: string;
  value: number | null;
  unit: string;
  decimals: number;
  where: string | null;
  Icon: LucideIcon;
}

// 各圖層的大數字代表值。
const BIG_BY_MODE: Record<LayerKey, MetricKey> = {
  temperature: "maxT",
  precipitation: "maxRain",
  radar: "maxRain",
  typhoon: "typhoonWind",
  wind: "maxWind",
  humidity: "avgHumidity",
  weather: "avgT",
  stations: "stations",
  counties: "maxT",
};
// 2×2 次要數值：依序取前四個（排除已作為大數字者）。
const SMALL_ORDER: MetricKey[] = ["maxT", "minT", "maxRain", "maxWind", "avgT"];

function average(meta: WeatherApiResponse, key: "temperature" | "humidity"): number | null {
  let sum = 0;
  let n = 0;
  for (const f of meta.data.features) {
    const v = f.properties[key];
    if (v === null) continue;
    sum += v;
    n++;
  }
  return n ? sum / n : null;
}

function buildMetrics(
  meta: WeatherApiResponse,
  typhoons: Typhoon[] | null
): Record<MetricKey, Metric> {
  const s = meta.summary;
  const ty = typhoons?.[0] ?? null;
  return {
    maxT: { label: "最高溫", value: s.maxTemperature?.value ?? null, unit: "°C", decimals: 1, where: s.maxTemperature?.stationName ?? null, Icon: ThermometerSun },
    minT: { label: "最低溫", value: s.minTemperature?.value ?? null, unit: "°C", decimals: 1, where: s.minTemperature?.stationName ?? null, Icon: ThermometerSnowflake },
    avgT: { label: "平均氣溫", value: average(meta, "temperature"), unit: "°C", decimals: 1, where: "全台測站", Icon: Thermometer },
    maxRain: { label: "最大雨量", value: s.maxPrecipitation?.value ?? null, unit: "mm", decimals: 1, where: s.maxPrecipitation?.stationName ?? null, Icon: CloudRain },
    maxWind: { label: "最大風速", value: s.maxWindSpeed?.value ?? null, unit: "m/s", decimals: 1, where: s.maxWindSpeed?.stationName ?? null, Icon: Wind },
    avgHumidity: { label: "平均濕度", value: average(meta, "humidity"), unit: "%", decimals: 0, where: "全台測站", Icon: Droplets },
    stations: { label: "測站數量", value: meta.stationCount, unit: "站", decimals: 0, where: meta.source, Icon: RadioTower },
    typhoonWind: {
      label: "颱風近中心風速",
      value: ty?.current?.maxWind ?? null,
      unit: "m/s",
      decimals: 0,
      where: ty ? ty.name : "目前無颱風",
      Icon: Tornado,
    },
  };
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

function Live({ stale }: { stale: boolean }) {
  return (
    <span
      className={`flex items-center gap-1 text-[10px] font-semibold tracking-wider ${
        stale ? "text-amber-300" : "text-emerald-300"
      }`}
    >
      <span className={`live-dot h-1.5 w-1.5 rounded-full ${stale ? "bg-amber-300" : "bg-emerald-400"}`} />
      {stale ? "DELAYED" : "LIVE"}
    </span>
  );
}

export default function WeatherSummaryPanel({
  meta,
  mode,
  typhoons = null,
  collapsible = true,
}: {
  meta: WeatherApiResponse;
  mode: LayerKey;
  typhoons?: Typhoon[] | null;
  collapsible?: boolean;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const metrics = useMemo(() => buildMetrics(meta, typhoons), [meta, typhoons]);
  const bigKey = BIG_BY_MODE[mode];
  const big = metrics[bigKey];
  const small = SMALL_ORDER.filter((k) => k !== bigKey).slice(0, 4);

  if (collapsible && collapsed) {
    return (
      <button
        onClick={() => setCollapsed(false)}
        className="glass pointer-events-auto flex items-center gap-2 !rounded-full py-1.5 pl-3 pr-2.5 text-sm text-gray-200 hover:bg-slate-900/70"
        aria-label="展開摘要"
      >
        <big.Icon size={15} strokeWidth={1.75} className="text-accent" />
        <span className="text-xs text-gray-400">{big.label}</span>
        <Num value={big.value} decimals={big.decimals} dataKey={meta.fetchedAt} className="font-semibold text-white" />
        {big.value !== null && <span className="text-xs text-gray-400">{big.unit}</span>}
        <Live stale={meta.stale} />
      </button>
    );
  }

  return (
    <div className="glass hud pointer-events-auto w-72 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-gray-400">
          <big.Icon size={13} strokeWidth={1.75} className="text-accent" />
          {big.label}
        </span>
        <div className="flex items-center gap-2">
          <Live stale={meta.stale} />
          {collapsible && (
            <button
              onClick={() => setCollapsed(true)}
              className="rounded p-0.5 text-gray-400 hover:bg-white/10 hover:text-gray-200"
              aria-label="收合摘要"
            >
              <ChevronUp size={14} strokeWidth={2} />
            </button>
          )}
        </div>
      </div>

      <div className="mt-1 flex items-baseline gap-1.5">
        <Num
          value={big.value}
          decimals={big.decimals}
          dataKey={meta.fetchedAt}
          className="text-5xl font-semibold leading-none tracking-tight text-white"
        />
        {big.value !== null && <span className="text-base text-gray-400">{big.unit}</span>}
      </div>
      <div className="mt-1.5 flex items-center gap-1 text-xs text-gray-400">
        <MapPin size={12} strokeWidth={1.75} className="shrink-0" />
        <span className="truncate">{big.where ?? "—"}</span>
        <span className="text-gray-600">·</span>
        <span className="num shrink-0">{fmtTime(meta.updatedAt)}</span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-1.5">
        {small.map((k) => {
          const m = metrics[k];
          return (
            <div key={k} className="rounded-lg border border-white/5 bg-white/[0.04] px-2.5 py-1.5">
              <div className="flex items-center gap-1 text-[10px] text-gray-400">
                <m.Icon size={11} strokeWidth={1.75} />
                {m.label}
              </div>
              <div className="text-gray-100">
                <Num value={m.value} decimals={m.decimals} dataKey={meta.fetchedAt} className="text-base font-semibold" />
                <span className="ml-0.5 text-[10px] text-gray-400">{m.unit}</span>
              </div>
              <div className="truncate text-[10px] text-gray-500">{m.where ?? "—"}</div>
            </div>
          );
        })}
      </div>

      <div className="mt-2.5 text-[10px] text-gray-500">
        {meta.source} · <span className="num">{meta.stationCount}</span> 站 ·{" "}
        {meta.stale ? "資料庫舊資料" : meta.cached ? "資料庫快取" : "即時 API"}
      </div>

      {meta.stale && (
        <div className="mt-2 flex items-center gap-1.5 rounded-md bg-amber-500/10 px-2 py-1 text-[11px] text-amber-300">
          <TriangleAlert size={12} strokeWidth={2} className="shrink-0" />
          外部 API 暫時無法連線，顯示先前快取資料。
        </div>
      )}
    </div>
  );
}
