"use client";

import { useEffect, useMemo } from "react";
import type { WeatherFeature } from "@/lib/types";
import { accentColor, themeTemperature, type ThemePref } from "@/lib/theme";

function averageTemp(features: WeatherFeature[]): number | null {
  let sum = 0;
  let n = 0;
  for (const f of features) {
    const t = f.properties.temperature;
    if (t === null) continue;
    sum += t;
    n++;
  }
  return n ? sum / n : null;
}

function nearestTemp(
  features: WeatherFeature[],
  loc: { lat: number; lng: number }
): number | null {
  const k = Math.cos((loc.lat * Math.PI) / 180);
  let best: number | null = null;
  let bestD = Infinity;
  for (const f of features) {
    const t = f.properties.temperature;
    if (t === null) continue;
    const [lng, lat] = f.geometry.coordinates;
    const d = ((lng - loc.lng) * k) ** 2 + (lat - loc.lat) ** 2;
    if (d < bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}

/**
 * 依氣溫設定 --accent：預設用全台測站平均氣溫，定位成功後改用最近測站氣溫；
 * 偏好為冷／暖時固定端點色。顏色過渡由 globals.css 的 transition 負責。
 */
export function useAccentTheme(
  features: WeatherFeature[] | null,
  userLocation: { lat: number; lng: number } | null,
  pref: ThemePref
): number | null {
  const autoTemp = useMemo(() => {
    if (!features) return null;
    return userLocation ? nearestTemp(features, userLocation) : averageTemp(features);
  }, [features, userLocation]);

  const temp = themeTemperature(pref, autoTemp);

  useEffect(() => {
    if (temp === null) return;
    document.documentElement.style.setProperty("--accent", accentColor(temp));
  }, [temp]);

  return temp;
}

const PREF_KEY = "twm:theme";

export function loadThemePref(): ThemePref {
  try {
    const v = localStorage.getItem(PREF_KEY);
    return v === "cool" || v === "warm" ? v : "auto";
  } catch {
    return "auto";
  }
}

export function saveThemePref(pref: ThemePref): void {
  try {
    localStorage.setItem(PREF_KEY, pref);
  } catch {
    // 無痕模式等無法寫入時忽略。
  }
}
