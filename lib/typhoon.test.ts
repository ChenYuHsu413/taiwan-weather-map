import { describe, expect, it } from "vitest";
import { filterStaleTyphoons } from "./typhoon";
import type { Typhoon, TyphoonFix } from "./types";

const NOW = new Date("2026-08-01T12:00:00+08:00").getTime();

function fix(time: string | null): TyphoonFix {
  return {
    time,
    tau: null,
    lng: 121,
    lat: 23,
    pressure: null,
    maxWind: null,
    gust: null,
    radius70: null,
    stormRadius: null,
    severeRadius: null,
    moveDir: null,
    moveSpeed: null,
  };
}

function typhoon(id: string, pastTimes: (string | null)[]): Typhoon {
  const past = pastTimes.map(fix);
  return {
    id,
    name: id,
    enName: null,
    category: null,
    past,
    current: past.length ? past[past.length - 1] : null,
    forecast: [],
  };
}

describe("filterStaleTyphoons", () => {
  it("保留 24 小時內有分析點的颱風", () => {
    const t = typhoon("fresh", ["2026-07-31T06:00:00+08:00", "2026-08-01T08:00:00+08:00"]);
    expect(filterStaleTyphoons([t], NOW, 24)).toEqual([t]);
  });

  it("排除最後分析點超過 24 小時的颱風", () => {
    const t = typhoon("old", ["2026-07-30T08:00:00+08:00", "2026-07-31T11:00:00+08:00"]);
    expect(filterStaleTyphoons([t], NOW, 24)).toEqual([]);
  });

  it("以最後一筆分析點判斷，而非第一筆", () => {
    const t = typhoon("long-lived", ["2026-07-25T08:00:00+08:00", "2026-08-01T11:00:00+08:00"]);
    expect(filterStaleTyphoons([t], NOW, 24)).toHaveLength(1);
  });

  it("恰好等於門檻時保留", () => {
    const t = typhoon("edge", ["2026-07-31T12:00:00+08:00"]);
    expect(filterStaleTyphoons([t], NOW, 24)).toHaveLength(1);
  });

  it("門檻可調整", () => {
    const t = typhoon("6h", ["2026-08-01T05:00:00+08:00"]);
    expect(filterStaleTyphoons([t], NOW, 6)).toEqual([]);
    expect(filterStaleTyphoons([t], NOW, 12)).toHaveLength(1);
  });

  it("無分析點或時間無法解析者保留", () => {
    const none = typhoon("none", []);
    const bad = typhoon("bad", ["not-a-date"]);
    expect(filterStaleTyphoons([none, bad], NOW, 24)).toHaveLength(2);
  });

  it("多個颱風只剔除過期者", () => {
    const fresh = typhoon("fresh", ["2026-08-01T08:00:00+08:00"]);
    const old = typhoon("old", ["2026-07-29T08:00:00+08:00"]);
    expect(filterStaleTyphoons([old, fresh], NOW, 24).map((t) => t.id)).toEqual(["fresh"]);
  });
});
