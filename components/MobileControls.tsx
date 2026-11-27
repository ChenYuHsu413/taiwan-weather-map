"use client";

import { useState } from "react";
import { Info, LocateFixed, RefreshCw, Settings, X } from "lucide-react";
import type { LayerKey, Typhoon, WeatherApiResponse } from "@/lib/types";
import type { ThemePref } from "@/lib/theme";
import { MODES, SettingsPanel } from "@/components/WeatherLayerControl";
import WeatherSummaryPanel from "@/components/WeatherSummaryPanel";
import WeatherLegend from "@/components/WeatherLegend";
import { Countdown } from "@/components/BottomDock";

interface Props {
  meta: WeatherApiResponse;
  typhoons: Typhoon[] | null;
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
  locateMsg: string | null;
  userLocation: { lat: number; lng: number } | null;
  onRefresh: () => void;
  refreshing: boolean;
  nextUpdateAt: number | null;
  /** 雷達／颱風時間軸或風場資料來源，堆在工具列上方。 */
  timeline: React.ReactNode;
  themePref: ThemePref;
  onThemePrefChange: (p: ThemePref) => void;
}

// 手機版控制層：桌機（md 以上）完全不顯示，改由 page.tsx 的原四角面板負責。
// 設計原則：地圖優先，控制項收進底部列與可召喚的 bottom sheet。
export default function MobileControls({
  meta,
  typhoons,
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
  locateMsg,
  userLocation,
  onRefresh,
  refreshing,
  nextUpdateAt,
  timeline,
  themePref,
  onThemePrefChange,
}: Props) {
  const [sheet, setSheet] = useState<null | "summary" | "settings">(null);
  const close = () => setSheet(null);

  return (
    <div className="md:hidden">
      {/* 底部控制堆疊（由上而下）：時間軸 → 工具列 → 色階 → 圖層列，彼此不重疊 */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[900] flex flex-col gap-2 px-3 pb-8">
        {timeline && (
          <div className="glass pointer-events-auto px-3.5 py-2.5">{timeline}</div>
        )}

        {/* 工具列：更新時間／下次更新倒數、摘要、設定 */}
        <div className="pointer-events-auto flex items-center justify-between gap-2">
          <button
            onClick={onRefresh}
            disabled={refreshing}
            aria-label="重新整理"
            className="glass flex items-center gap-2 !rounded-full px-3 py-1.5 text-[11px] text-gray-200"
          >
            <RefreshCw size={12} strokeWidth={2} className={refreshing ? "animate-spin" : ""} />
            <span className="num">
              {new Date(meta.updatedAt).toLocaleTimeString("zh-TW", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
              })}
            </span>
            <span className="text-gray-500">·</span>
            <span className="text-accent">
              <Countdown target={nextUpdateAt} />
            </span>
          </button>
          <div className="flex items-center gap-2">
            <SquareBtn label="摘要" onClick={() => setSheet("summary")}>
              <Info size={18} strokeWidth={1.75} />
            </SquareBtn>
            <SquareBtn label="設定" onClick={() => setSheet("settings")}>
              <Settings size={18} strokeWidth={1.75} />
            </SquareBtn>
          </div>
        </div>

        {/* 色階條（常駐，跟著目前圖層變化） */}
        <div className="pointer-events-auto flex justify-center">
          {mode === "typhoon" ? (
            // 颱風圖例在手機改用精簡橫排，避免遮住南台灣。
            <div className="glass px-3 py-2">
              <WeatherLegend mode={mode} bare />
            </div>
          ) : (
            <WeatherLegend mode={mode} />
          )}
        </div>

        {/* 圖層列：桌機 icon rail 的手機版，橫向可捲動 */}
        <div className="glass pointer-events-auto flex gap-1 overflow-x-auto p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {MODES.map((m) => (
            <button
              key={m.key}
              onClick={() => onModeChange(m.key)}
              aria-pressed={mode === m.key}
              className={`flex shrink-0 flex-col items-center gap-0.5 rounded-[10px] px-3 py-1.5 text-[11px] transition ${
                mode === m.key ? "is-active" : "text-gray-300"
              }`}
            >
              <m.Icon size={18} strokeWidth={1.75} />
              <span className="whitespace-nowrap">{m.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 摘要 sheet */}
      {sheet === "summary" && (
        <Backdrop onClose={close}>
          <div
            className="relative mb-4"
            onClick={(e) => e.stopPropagation()}
          >
            <WeatherSummaryPanel meta={meta} mode={mode} typhoons={typhoons} collapsible={false} />
            <CloseX onClick={close} />
          </div>
        </Backdrop>
      )}

      {/* 設定 sheet：底圖、圖層開關、定位 */}
      {sheet === "settings" && (
        <Backdrop onClose={close}>
          <div
            className="glass relative w-full max-w-md !rounded-b-none !rounded-t-2xl p-4 pb-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20" />
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">地圖設定</h2>
              <button
                onClick={close}
                className="rounded-md bg-white/10 px-2.5 py-1 text-xs text-gray-200"
              >
                關閉
              </button>
            </div>

            <SettingsPanel
              mode={mode}
              basemap={basemap}
              onBasemapChange={onBasemapChange}
              showCounties={showCounties}
              onToggleCounties={onToggleCounties}
              showWindStations={showWindStations}
              onToggleWindStations={onToggleWindStations}
              showTempLabels={showTempLabels}
              onToggleTempLabels={onToggleTempLabels}
              themePref={themePref}
              onThemePrefChange={onThemePrefChange}
            />

            <button
              onClick={onLocate}
              disabled={locating}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-emerald-600/90 px-3 py-2.5 text-sm text-white transition disabled:opacity-60"
            >
              <LocateFixed size={16} strokeWidth={1.75} />
              {locating ? "定位中…" : "定位我的位置"}
            </button>
            {locateMsg && !userLocation && (
              <div className="mt-2 rounded-md bg-amber-500/20 px-3 py-2 text-xs text-amber-200">
                {locateMsg}
              </div>
            )}
          </div>
        </Backdrop>
      )}
    </div>
  );
}

function SquareBtn({
  children,
  label,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="glass flex h-10 w-10 items-center justify-center !rounded-full text-gray-100"
    >
      {children}
    </button>
  );
}

// 底部對齊的半透明遮罩，點擊空白處關閉。
function Backdrop({
  children,
  onClose,
}: {
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[1100] flex items-end justify-center"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/50" />
      <div className="relative w-full flex justify-center">{children}</div>
    </div>
  );
}

function CloseX({ onClick }: { onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label="關閉"
      className="absolute -top-3 -right-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-gray-100 shadow-lg backdrop-blur"
    >
      <X size={16} strokeWidth={2} />
    </button>
  );
}
