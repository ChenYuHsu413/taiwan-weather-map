"use client";

import type { LayerKey } from "@/lib/types";
import { WEATHER_LEGEND } from "@/lib/weather-icons";
import {
  TEMP_STOPS,
  WIND_STOPS,
  HUMIDITY_STOPS,
  PRECIP_STOPS,
  type ScaleStop,
} from "@/lib/color-scale";

interface Variant {
  /** 不帶玻璃外框（嵌在 dock 內）。 */
  bare?: boolean;
  /** 較寬的色階（無時間軸的圖層放在 dock 時使用）。 */
  wide?: boolean;
}

function frame({ bare, wide }: Variant, extra = ""): string {
  const width = wide ? "w-[min(420px,60vw)]" : "w-60";
  return `${bare ? "" : "glass p-2.5"} ${width} ${extra}`;
}

/** 橫向漸層色階條：左側單位 + 漸層 + 邊界數字。 */
function GradientBar({
  unit,
  stops,
  variant,
}: {
  unit: string;
  stops: ScaleStop[];
  variant: Variant;
}) {
  const gradient = `linear-gradient(to right, ${stops.map((s) => s.color).join(", ")})`;
  // 邊界值＝各段的上限（最後一段為 Infinity，略過）。
  const bounds = stops.slice(0, -1).map((s) => s.max);
  return (
    <div className={frame(variant, "pointer-events-auto")}>
      <div className="flex items-center gap-2">
        <span className="shrink-0 text-xs font-semibold text-gray-100">{unit}</span>
        <div className="flex-1">
          <div className="h-2 w-full rounded-full" style={{ background: gradient }} />
          <div className="num mt-1 flex justify-between text-[9px] text-gray-400">
            {bounds.map((b) => (
              <span key={b}>{b}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const TYPHOON_CATEGORIES = [
  ["熱帶低壓", "#38bdf8"],
  ["輕度", "#facc15"],
  ["中度", "#fb923c"],
  ["強烈", "#f43f5e"],
] as const;

function TyphoonLegend({ variant }: { variant: Variant }) {
  const items = (
    <>
      <span className="flex items-center gap-1.5">
        <span className="h-0.5 w-5 shrink-0 bg-slate-300" />
        過去路徑
      </span>
      <span className="flex items-center gap-1.5">
        <span
          className="h-0.5 w-5 shrink-0"
          style={{
            backgroundImage:
              "repeating-linear-gradient(to right, currentColor 0 5px, transparent 5px 10px)",
          }}
        />
        官方預報
      </span>
      <span className="flex items-center gap-1.5">
        <span className="h-3 w-5 shrink-0 rounded border border-rose-400/70 bg-rose-500/15" />
        70% 不確定錐
      </span>
      <span className="flex items-center gap-1.5">
        <span className="relative h-3 w-3 shrink-0 rounded-full border border-amber-400 bg-amber-400/15">
          <span className="absolute inset-[3px] rounded-full border border-red-500 bg-red-500/25" />
        </span>
        暴風圈 七級／十級
      </span>
    </>
  );
  const cats = TYPHOON_CATEGORIES.map(([label, c]) => (
    <span key={label} className="flex items-center gap-1">
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: c }} />
      {label}
    </span>
  ));

  if (variant.bare) {
    return (
      <div className="flex max-w-[300px] flex-wrap gap-x-3 gap-y-1 text-[11px] text-gray-300">
        {items}
        {cats}
      </div>
    );
  }
  return (
    <div className={frame(variant, "pointer-events-auto text-xs text-gray-300")}>
      <div className="mb-1.5 font-semibold text-gray-100">颱風路徑</div>
      <div className="flex flex-col gap-1">{items}</div>
      <div className="mb-0.5 mt-1.5 text-[11px] font-medium text-gray-400">強度分級</div>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5">{cats}</div>
    </div>
  );
}

export default function WeatherLegend({ mode, bare, wide }: { mode: LayerKey } & Variant) {
  const variant = { bare, wide };
  if (mode === "temperature") return <GradientBar unit="°C" stops={TEMP_STOPS} variant={variant} />;
  if (mode === "wind") return <GradientBar unit="m/s" stops={WIND_STOPS} variant={variant} />;
  if (mode === "humidity") return <GradientBar unit="%" stops={HUMIDITY_STOPS} variant={variant} />;
  if (mode === "precipitation") return <GradientBar unit="mm" stops={PRECIP_STOPS} variant={variant} />;

  if (mode === "radar") {
    return (
      <div className={frame({ ...variant, wide: false }, "pointer-events-auto")}>
        <div className="flex items-center gap-2">
          <span className="shrink-0 text-xs font-semibold text-gray-100">回波</span>
          <div className="flex-1">
            <div className="h-2 w-full rounded-full bg-gradient-to-r from-sky-400 via-lime-400 via-yellow-400 to-red-500" />
            <div className="mt-1 flex justify-between text-[9px] text-gray-400">
              <span>弱</span>
              <span>強</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (mode === "typhoon") return <TyphoonLegend variant={variant} />;

  if (mode === "weather") {
    return (
      <div className={`${bare ? "" : "glass p-2.5"} pointer-events-auto`}>
        <div className={`grid gap-x-3 gap-y-1 ${bare ? "grid-flow-col grid-rows-1" : "grid-cols-3"}`}>
          {WEATHER_LEGEND.map((it) => (
            <div key={it.label} className="flex items-center gap-1.5">
              <it.kind.Icon size={15} strokeWidth={1.75} color={it.kind.color} />
              <span className="whitespace-nowrap text-xs text-gray-300">{it.label}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
}
