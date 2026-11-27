import { describe, expect, it } from "vitest";
import { idwAt, idwPoints } from "./idw";
import type { WeatherFeature } from "./types";

const f = (lng: number, lat: number, temperature: number | null): WeatherFeature => ({
  type: "Feature",
  geometry: { type: "Point", coordinates: [lng, lat] },
  properties: {
    stationId: `${lng},${lat}`,
    stationName: "",
    county: null,
    town: null,
    observedAt: null,
    temperature,
    humidity: null,
    pressure: null,
    windSpeed: null,
    windDirection: null,
    gustSpeed: null,
    precipitation: null,
    uvi: null,
    weather: null,
  },
});

describe("idw", () => {
  const pts = idwPoints([f(120, 23, 10), f(122, 23, 30), f(121, 24, null)], "temperature");

  it("略過缺值測站", () => {
    expect(pts.val).toEqual([10, 30]);
  });

  it("與測站重合時取該站值", () => {
    expect(idwAt(pts, 120, 23)).toBe(10);
  });

  it("等距點取平均，靠近者權重較大", () => {
    expect(idwAt(pts, 121, 23)).toBeCloseTo(20);
    const near = idwAt(pts, 120.5, 23);
    expect(near).toBeGreaterThan(10);
    expect(near).toBeLessThan(20);
    // 距離 0.5 與 1.5：權重 4 與 1/2.25 → (4*10 + 0.444*30) / 4.444 = 12
    expect(near).toBeCloseTo(12);
  });
});
