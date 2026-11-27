// 反距離加權（IDW，冪次 2）單點內插，供滑鼠準星讀數使用。
// 公式與 components/InterpolatedField.tsx 逐像素的內插迴圈一致；該處為效能刻意保留內聯版本
// （抽成函式呼叫實測慢約 15–20%），兩邊修改時需同步。

import type { WeatherFeature } from "./types";

export interface IdwPoints {
  lng: number[];
  lat: number[];
  val: number[];
}

/** 取出有值測站的座標與數值。 */
export function idwPoints(
  features: WeatherFeature[],
  metric: "temperature" | "precipitation" | "humidity"
): IdwPoints {
  const lng: number[] = [];
  const lat: number[] = [];
  const val: number[] = [];
  for (const f of features) {
    const v = f.properties[metric];
    if (v === null) continue;
    lng.push(f.geometry.coordinates[0]);
    lat.push(f.geometry.coordinates[1]);
    val.push(v);
  }
  return { lng, lat, val };
}

/** 在 (lng, lat) 的 IDW 內插值；與測站重合時直接取該站值。呼叫端需保證至少一個點。 */
export function idwAt(p: IdwPoints, lng: number, lat: number): number {
  const n = p.val.length;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    const dx = p.lng[i] - lng;
    const dy = p.lat[i] - lat;
    const d2 = dx * dx + dy * dy;
    if (d2 < 1e-9) return p.val[i];
    const w = 1 / d2; // IDW 冪次 2：權重 = 1/距離平方
    num += w * p.val[i];
    den += w;
  }
  return num / den;
}
