"use client";

import {
  CloudRain,
  CloudSun,
  Droplets,
  LocateFixed,
  MapPin,
  Radar,
  Thermometer,
  Tornado,
  Wind,
  type LucideIcon,
} from "lucide-react";
import type { LayerKey } from "@/lib/types";
import type { ThemePref } from "@/lib/theme";

export const MODES: { key: LayerKey; label: string; Icon: LucideIcon }[] = [
  { key: "temperature", label: "氣溫", Icon: Thermometer },
  { key: "precipitation", label: "雨量", Icon: CloudRain },
  { key: "radar", label: "雷達", Icon: Radar },
  { key: "typhoon", label: "颱風", Icon: Tornado },
  { key: "wind", label: "風速風向", Icon: Wind },
  { key: "humidity", label: "濕度", Icon: Droplets },
  { key: "weather", label: "天氣", Icon: CloudSun },
  { key: "stations", label: "測站點位", Icon: MapPin },
];

export const THEME_OPTIONS: { key: ThemePref; label: string }[] = [
  { key: "auto", label: "自動" },
  { key: "cool", label: "冷" },
  { key: "warm", label: "暖" },
];

interface Props {
  mode: LayerKey;
  onModeChange: (m: LayerKey) => void;
  basemap: "dark" | "osm";
  onBasemapChange: (b: "dark" | "osm") => void;
  showCounties: boolean;
  onToggleCounties: (v: boolean) => void;
  showWindStations: boolean;
  onToggleWindStations: (v: boolean) => void;
  showTempLabels: boolean;
  onToggleTempLabels: (v: boolean) => void;
  onLocate: () => void;
  locating: boolean;
  themePref: ThemePref;
  onThemePrefChange: (p: ThemePref) => void;
}

export default function WeatherLayerControl({
  mode,
  onModeChange,
  basemap,
  onBasemapChange,
  showCounties,
  onToggleCounties,
  showWindStations,
  onToggleWindStations,
  showTempLabels,
  onToggleTempLabels,
  onLocate,
  locating,
  themePref,
  onThemePrefChange,
}: Props) {
  return (
    <div className="glass pointer-events-auto w-56 p-3">
      <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
        圖層
      </div>
      <div className="grid grid-cols-1 gap-1">
        {MODES.map((m) => (
          <button
            key={m.key}
            onClick={() => onModeChange(m.key)}
            className={`flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition ${
              mode === m.key
                ? "is-active"
                : "bg-white/5 text-gray-200 hover:bg-white/10"
            }`}
          >
            <m.Icon size={16} strokeWidth={1.75} />
            <span>{m.label}</span>
          </button>
        ))}
      </div>

      <label className="mt-3 flex cursor-pointer items-center gap-2 rounded-md bg-white/5 px-3 py-2 text-sm text-gray-200 hover:bg-white/10">
        <input
          type="checkbox"
          checked={showCounties}
          onChange={(e) => onToggleCounties(e.target.checked)}
          className="accent-[var(--accent)]"
        />
        縣市界線
      </label>

      {mode === "wind" && (
        <label className="mt-2 flex cursor-pointer items-center gap-2 rounded-md bg-white/5 px-3 py-2 text-sm text-gray-200 hover:bg-white/10">
          <input
            type="checkbox"
            checked={showWindStations}
            onChange={(e) => onToggleWindStations(e.target.checked)}
            className="accent-[var(--accent)]"
          />
          風場測站箭頭
        </label>
      )}

      {mode === "temperature" && (
        <label className="mt-2 flex cursor-pointer items-center gap-2 rounded-md bg-white/5 px-3 py-2 text-sm text-gray-200 hover:bg-white/10">
          <input
            type="checkbox"
            checked={showTempLabels}
            onChange={(e) => onToggleTempLabels(e.target.checked)}
            className="accent-[var(--accent)]"
          />
          氣溫數字標籤
        </label>
      )}

      <div className="mt-3 border-t border-white/10 pt-3">
        <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">
          底圖
        </div>
        <div className="grid grid-cols-2 gap-1">
          {(
            [
              { key: "dark", label: "深色" },
              { key: "osm", label: "街道圖" },
            ] as const
          ).map((b) => (
            <button
              key={b.key}
              onClick={() => onBasemapChange(b.key)}
              className={`rounded-md px-3 py-1.5 text-sm transition ${
                basemap === b.key
                  ? "is-active"
                  : "bg-white/5 text-gray-200 hover:bg-white/10"
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 border-t border-white/10 pt-3">
        <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-400">
          主題
        </div>
        <div className="grid grid-cols-3 gap-1">
          {THEME_OPTIONS.map((o) => (
            <button
              key={o.key}
              onClick={() => onThemePrefChange(o.key)}
              className={`rounded-md px-2 py-1.5 text-sm transition ${
                themePref === o.key
                  ? "is-active"
                  : "bg-white/5 text-gray-200 hover:bg-white/10"
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={onLocate}
        disabled={locating}
        className="mt-3 flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600/90 px-3 py-2 text-sm text-white transition hover:bg-emerald-600 disabled:opacity-60"
      >
        <LocateFixed size={16} strokeWidth={1.75} />
        {locating ? "定位中…" : "定位我的位置"}
      </button>
    </div>
  );
}
