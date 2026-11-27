import { describe, expect, it } from "vitest";
import { transformToGeoJSON } from "./weather-transform";
import type { CwaRawStation } from "./cwa";

function station(over: Partial<CwaRawStation> & { we?: Record<string, unknown> } = {}): CwaRawStation {
  const { we, ...rest } = over;
  return {
    StationId: "466920",
    StationName: "臺北",
    ObsTime: { DateTime: "2026-08-01T12:00:00+08:00" },
    GeoInfo: {
      CountyName: "臺北市",
      TownName: "中正區",
      Coordinates: [
        { CoordinateName: "TWD67", StationLongitude: 121.5, StationLatitude: 25.0 },
        { CoordinateName: "WGS84", StationLongitude: "121.51", StationLatitude: "25.04" },
      ],
    },
    WeatherElement: {
      AirTemperature: "30.5",
      RelativeHumidity: 70,
      AirPressure: -99,
      WindSpeed: "-9999",
      WindDirection: "X",
      Now: { Precipitation: "T" },
      GustInfo: { PeakGustSpeed: "5.2" },
      Weather: "晴",
      ...(we ?? {}),
    },
    ...rest,
  };
}

const run = (stations: CwaRawStation[]) =>
  transformToGeoJSON({ records: { Station: stations } }, "CWA O-A0003-001");

describe("transformToGeoJSON", () => {
  it("轉成 GeoJSON 並優先取 WGS84 座標", () => {
    const fc = run([station()]);
    expect(fc.type).toBe("FeatureCollection");
    expect(fc.source).toBe("CWA O-A0003-001");
    expect(fc.features).toHaveLength(1);
    expect(fc.features[0].geometry.coordinates).toEqual([121.51, 25.04]);
  });

  it("數值轉型；缺值哨兵與 X 轉 null；T（微量雨）轉 0", () => {
    const p = run([station()]).features[0].properties;
    expect(p.temperature).toBe(30.5);
    expect(p.humidity).toBe(70);
    expect(p.pressure).toBeNull();
    expect(p.windSpeed).toBeNull();
    expect(p.windDirection).toBeNull();
    expect(p.precipitation).toBe(0);
    expect(p.gustSpeed).toBe(5.2);
    expect(p.weather).toBe("晴");
    expect(p.county).toBe("臺北市");
  });

  it("排除無 ID 或座標超出台灣範圍的測站", () => {
    const fc = run([
      station({ StationId: "" }),
      station({
        StationId: "X1",
        GeoInfo: { Coordinates: [{ CoordinateName: "WGS84", StationLongitude: 140, StationLatitude: 35 }] },
      }),
      station({ StationId: "X2", GeoInfo: {} }),
    ]);
    expect(fc.features).toHaveLength(0);
  });

  it("同 stationId 只保留觀測時間最新者", () => {
    const fc = run([
      station({ we: { AirTemperature: 20 }, ObsTime: { DateTime: "2026-08-01T10:00:00+08:00" } }),
      station({ we: { AirTemperature: 25 }, ObsTime: { DateTime: "2026-08-01T11:00:00+08:00" } }),
      station({ we: { AirTemperature: 22 }, ObsTime: { DateTime: "2026-08-01T09:00:00+08:00" } }),
    ]);
    expect(fc.features).toHaveLength(1);
    expect(fc.features[0].properties.temperature).toBe(25);
  });

  it("updatedAt 取所有測站最新觀測時間；無時區的時間轉為 ISO", () => {
    const fc = run([
      station({ StationId: "A", ObsTime: { DateTime: "2026-08-01T10:00:00+08:00" } }),
      station({ StationId: "B", ObsTime: { DateTime: "2026-08-01T11:00:00+08:00" } }),
      station({ StationId: "C", ObsTime: { DateTime: "2026-08-01 08:00:00" } }),
    ]);
    expect(fc.updatedAt).toBe("2026-08-01T11:00:00+08:00");
    const c = fc.features.find((f) => f.properties.stationId === "C")!;
    expect(c.properties.observedAt).toMatch(/Z$/);
  });

  it("無測站時 features 為空且 updatedAt 仍有值", () => {
    const fc = transformToGeoJSON({}, "src");
    expect(fc.features).toEqual([]);
    expect(Number.isNaN(new Date(fc.updatedAt).getTime())).toBe(false);
  });
});
