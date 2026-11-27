// 介面主題強調色：依氣溫在 OKLCH 空間內插（青 → 天藍 → 薰衣草 → 珊瑚 → 琥珀）。
// 只影響 UI 強調色（--accent），資料色階不受影響。

export type ThemePref = "auto" | "cool" | "warm";

export const THEME_COOL_TEMP = 15;
export const THEME_WARM_TEMP = 30;

// [溫度 °C, L, C, H]
const STOPS: [number, number, number, number][] = [
  [15, 0.8, 0.13, 200],
  [18.75, 0.76, 0.12, 240],
  [22.5, 0.74, 0.11, 295],
  [26.25, 0.72, 0.15, 25],
  [30, 0.79, 0.16, 65],
];

export interface Oklch {
  l: number;
  c: number;
  h: number;
}

/** 色相走最短角度內插，結果落在 [0, 360)。 */
function lerpHue(a: number, b: number, f: number): number {
  const diff = ((b - a + 540) % 360) - 180;
  return (((a + diff * f) % 360) + 360) % 360;
}

/** 依溫度取 OKLCH 色；低於 15°C／高於 30°C 取端點。 */
export function accentOklch(temp: number): Oklch {
  const first = STOPS[0];
  const last = STOPS[STOPS.length - 1];
  if (!Number.isFinite(temp) || temp <= first[0]) return { l: first[1], c: first[2], h: first[3] };
  if (temp >= last[0]) return { l: last[1], c: last[2], h: last[3] };
  let i = 0;
  while (temp > STOPS[i + 1][0]) i++;
  const [t0, l0, c0, h0] = STOPS[i];
  const [t1, l1, c1, h1] = STOPS[i + 1];
  const f = (temp - t0) / (t1 - t0);
  return { l: l0 + (l1 - l0) * f, c: c0 + (c1 - c0) * f, h: lerpHue(h0, h1, f) };
}

const r3 = (n: number) => Math.round(n * 1000) / 1000;

/** 輸出 CSS oklch() 字串。 */
export function accentColor(temp: number): string {
  const { l, c, h } = accentOklch(temp);
  return `oklch(${r3(l)} ${r3(c)} ${r3(h)})`;
}

/** 依偏好決定主題溫度：冷／暖固定端點，自動則用實際氣溫。 */
export function themeTemperature(pref: ThemePref, auto: number | null): number | null {
  if (pref === "cool") return THEME_COOL_TEMP;
  if (pref === "warm") return THEME_WARM_TEMP;
  return auto;
}
