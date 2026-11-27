"use client";

import { useEffect, useRef, useState } from "react";
import {
  CloudRain,
  CloudSun,
  Droplets,
  LocateFixed,
  MapPin,
  Radar,
  Settings,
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

export interface SettingsProps {
  mode: LayerKey;
  basemap: "dark" | "osm";
  onBasemapChange: (b: "dark" | "osm") => void;
  showCounties: boolean;
  onToggleCounties: (v: boolean) => void;
  showWindStations: boolean;
  onToggleWindStations: (v: boolean) => void;
  showTempLabels: boolean;
  onToggleTempLabels: (v: boolean) => void;
  themePref: ThemePref;
  onThemePrefChange: (p: ThemePref) => void;
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-sm text-gray-200 hover:bg-white/5">
      {label}
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-[var(--accent)]"
      />
    </label>
  );
}

function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly { key: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex gap-1 rounded-lg bg-white/[0.04] p-1">
      {options.map((o) => (
        <button
          key={o.key}
          onClick={() => onChange(o.key)}
          className={`flex-1 rounded-md px-2 py-1.5 text-sm transition ${
            value === o.key ? "is-active" : "text-gray-300 hover:bg-white/5"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

const BASEMAP_OPTIONS = [
  { key: "dark", label: "深色" },
  { key: "osm", label: "街道圖" },
] as const;

/** 地圖設定內容：桌機放在 rail 的 popover，手機放在 bottom sheet。 */
export function SettingsPanel(p: SettingsProps) {
  return (
    <div className="space-y-3">
      <div>
        <Toggle checked={p.showCounties} onChange={p.onToggleCounties} label="縣市界線" />
        {p.mode === "wind" && (
          <Toggle checked={p.showWindStations} onChange={p.onToggleWindStations} label="風場測站箭頭" />
        )}
        {p.mode === "temperature" && (
          <Toggle checked={p.showTempLabels} onChange={p.onToggleTempLabels} label="氣溫數字標籤" />
        )}
      </div>
      <div>
        <div className="mb-1.5 px-1 text-[11px] font-medium uppercase tracking-wider text-gray-400">底圖</div>
        <Segmented options={BASEMAP_OPTIONS} value={p.basemap} onChange={p.onBasemapChange} />
      </div>
      <div>
        <div className="mb-1.5 px-1 text-[11px] font-medium uppercase tracking-wider text-gray-400">主題色</div>
        <Segmented options={THEME_OPTIONS} value={p.themePref} onChange={p.onThemePrefChange} />
      </div>
    </div>
  );
}

function RailButton({
  label,
  active,
  onClick,
  children,
  disabled,
}: {
  label: string;
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active}
      className={`group relative grid h-10 w-10 shrink-0 place-items-center rounded-[10px] transition disabled:opacity-50 ${
        active ? "is-active" : "text-gray-300 hover:bg-white/10 hover:text-white"
      }`}
    >
      {children}
      <span className="pointer-events-none absolute right-full top-1/2 mr-3 -translate-y-1/2 whitespace-nowrap rounded-md border border-white/10 bg-slate-950/90 px-2 py-1 text-xs text-gray-100 opacity-0 shadow-panel transition-opacity group-hover:opacity-100">
        {label}
      </span>
    </button>
  );
}

interface Props extends SettingsProps {
  onModeChange: (m: LayerKey) => void;
  onLocate: () => void;
  locating: boolean;
  locateMsg: string | null;
}

/** 桌機右側窄 icon rail：圖層切換 + 底部設定 popover 與定位。 */
export default function WeatherLayerControl(props: Props) {
  const { mode, onModeChange, onLocate, locating, locateMsg } = props;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  // 點擊外部或按 Esc 關閉 popover。
  useEffect(() => {
    if (!settingsOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setSettingsOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSettingsOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [settingsOpen]);

  return (
    <div className="glass hud pointer-events-auto flex flex-col items-center gap-1 p-1.5">
      {/* 不設 overflow：tooltip 需溢出到 rail 左側（rail 約 470px 高，桌機矮視窗 640px 仍放得下）。 */}
      <div className="flex flex-col items-center gap-1">
        {MODES.map((m) => (
          <RailButton
            key={m.key}
            label={m.label}
            active={mode === m.key}
            onClick={() => onModeChange(m.key)}
          >
            <m.Icon size={18} strokeWidth={1.75} />
          </RailButton>
        ))}
      </div>

      <div className="my-1 h-px w-7 shrink-0 bg-white/10" />

      <div ref={wrapRef} className="relative">
        <RailButton label="設定" active={settingsOpen} onClick={() => setSettingsOpen((v) => !v)}>
          <Settings size={18} strokeWidth={1.75} />
        </RailButton>
        {settingsOpen && (
          <div className="glass absolute bottom-0 right-full mr-3 w-60 p-3">
            <div className="mb-2 px-1 text-sm font-semibold text-white">地圖設定</div>
            <SettingsPanel {...props} />
          </div>
        )}
      </div>

      <div className="relative">
        <RailButton label={locating ? "定位中…" : "定位我的位置"} onClick={onLocate} disabled={locating}>
          <LocateFixed size={18} strokeWidth={1.75} className={locating ? "animate-pulse" : ""} />
        </RailButton>
        {locateMsg && (
          <div className="glass absolute bottom-0 right-full mr-3 w-56 px-3 py-2 text-xs text-amber-200">
            {locateMsg}
          </div>
        )}
      </div>
    </div>
  );
}
