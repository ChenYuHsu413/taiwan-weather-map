// 天氣現象文字 → lucide 線條圖示與代表色（地圖徽章、popup、圖例共用）。

import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Sun,
  Thermometer,
  type LucideIcon,
} from "lucide-react";

export interface WeatherKind {
  key: string;
  Icon: LucideIcon;
  color: string;
}

const KINDS = {
  thunder: { key: "thunder", Icon: CloudLightning, color: "#c4b5fd" },
  rain: { key: "rain", Icon: CloudRain, color: "#7dd3fc" },
  snow: { key: "snow", Icon: CloudSnow, color: "#e0f2fe" },
  fog: { key: "fog", Icon: CloudFog, color: "#94a3b8" },
  sunny: { key: "sunny", Icon: Sun, color: "#fcd34d" },
  partly: { key: "partly", Icon: CloudSun, color: "#fde68a" },
  cloudy: { key: "cloudy", Icon: Cloud, color: "#cbd5e1" },
  unknown: { key: "unknown", Icon: Thermometer, color: "#94a3b8" },
} satisfies Record<string, WeatherKind>;

export const ALL_WEATHER_KINDS: WeatherKind[] = Object.values(KINDS);

/** 依天氣現象文字分類。優先序：雷 > 雨 > 雪 > 霧/靄 > 晴 > 多雲 > 陰。 */
export function weatherKind(text: string | null): WeatherKind {
  const w = text ?? "";
  if (/雷/.test(w)) return KINDS.thunder;
  if (/雨/.test(w)) return KINDS.rain;
  if (/雪/.test(w)) return KINDS.snow;
  if (/霧|靄/.test(w)) return KINDS.fog;
  if (/晴/.test(w)) return KINDS.sunny;
  if (/多雲/.test(w)) return KINDS.partly;
  if (/陰/.test(w)) return KINDS.cloudy;
  return KINDS.unknown;
}

export const WEATHER_LEGEND: { label: string; kind: WeatherKind }[] = [
  { label: "晴", kind: KINDS.sunny },
  { label: "多雲", kind: KINDS.partly },
  { label: "陰", kind: KINDS.cloudy },
  { label: "有雨", kind: KINDS.rain },
  { label: "雷雨", kind: KINDS.thunder },
  { label: "霧/靄", kind: KINDS.fog },
];
