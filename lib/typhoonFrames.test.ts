import { describe, expect, it } from "vitest";
import { buildTyphoonTimeline, categorize, sampleAt, type TyMoment } from "./typhoonFrames";
import type { Typhoon, TyphoonFix } from "./types";

const H = 3600_000;

function fix(time: string | null, over: Partial<TyphoonFix> = {}): TyphoonFix {
  return {
    time,
    tau: null,
    lng: 125,
    lat: 20,
    pressure: null,
    maxWind: null,
    gust: null,
    radius70: null,
    stormRadius: null,
    severeRadius: null,
    moveDir: null,
    moveSpeed: null,
    ...over,
  };
}

function typhoon(id: string, past: TyphoonFix[], forecast: TyphoonFix[] = []): Typhoon {
  return {
    id,
    name: id,
    enName: null,
    category: null,
    past,
    current: past[past.length - 1] ?? null,
    forecast,
  };
}

const T0 = "2026-08-01T00:00:00Z";
const t0 = new Date(T0).getTime();

describe("categorize", () => {
  it.each([
    [null, null],
    [10, "熱帶性低氣壓"],
    [17.2, "輕度颱風"],
    [32.7, "中度颱風"],
    [51, "強烈颱風"],
  ])("maxWind=%s → %s", (w, expected) => {
    expect(categorize(w)).toBe(expected);
  });
});

describe("buildTyphoonTimeline", () => {
  it("無颱風回傳 null", () => {
    expect(buildTyphoonTimeline(null)).toBeNull();
    expect(buildTyphoonTimeline([])).toBeNull();
  });

  it("全部 fix 無有效時間時回傳 null", () => {
    expect(buildTyphoonTimeline([typhoon("a", [fix(null)])])).toBeNull();
  });

  it("預報點時刻＝InitialTime＋tau，並依時間排序", () => {
    const tl = buildTyphoonTimeline([
      typhoon(
        "a",
        [fix("2026-07-31T18:00:00Z"), fix(T0)],
        [fix(T0, { tau: 24 }), fix(T0, { tau: 12 })]
      ),
    ])!;
    const ts = tl.tracks[0].moments.map((m) => m.t);
    expect(ts).toEqual([t0 - 6 * H, t0, t0 + 12 * H, t0 + 24 * H]);
    expect(tl.tracks[0].moments.map((m) => m.isForecast)).toEqual([false, false, true, true]);
    expect(tl.tMin).toBe(t0 - 6 * H);
    expect(tl.tMax).toBe(t0 + 24 * H);
    expect(tl.tCurrent).toBe(t0);
  });

  it("多颱風：tCurrent 取最新分析時刻，ticks 去重排序", () => {
    const tl = buildTyphoonTimeline([
      typhoon("a", [fix(T0)], [fix(T0, { tau: 12 })]),
      typhoon("b", [fix("2026-08-01T06:00:00Z")], [fix(T0, { tau: 12 })]),
    ])!;
    expect(tl.tracks).toHaveLength(2);
    expect(tl.tCurrent).toBe(t0 + 6 * H);
    expect(tl.ticks).toEqual([t0, t0 + 6 * H, t0 + 12 * H]);
  });

  it("只有預報點時 tCurrent 退回 tMin", () => {
    const tl = buildTyphoonTimeline([typhoon("a", [], [fix(T0, { tau: 6 })])])!;
    expect(tl.tCurrent).toBe(tl.tMin);
  });
});

describe("sampleAt", () => {
  const m = (t: number, over: Partial<TyMoment> = {}): TyMoment => ({
    t,
    lat: 20,
    lng: 120,
    pressure: 1000,
    maxWind: 20,
    stormRadius: null,
    severeRadius: null,
    isForecast: false,
    ...over,
  });
  const moments = [m(0), m(10, { lat: 30, lng: 130, pressure: 980, maxWind: 40, stormRadius: 200, isForecast: true })];

  it("空軌跡回傳 null", () => {
    expect(sampleAt([], 0)).toBeNull();
  });

  it("超出範圍夾到端點", () => {
    expect(sampleAt(moments, -5)).toBe(moments[0]);
    expect(sampleAt(moments, 99)).toBe(moments[1]);
  });

  it("中間時刻線性內插，單邊缺值取有值者", () => {
    const s = sampleAt(moments, 5)!;
    expect(s.t).toBe(5);
    expect(s.lat).toBeCloseTo(25);
    expect(s.lng).toBeCloseTo(125);
    expect(s.pressure).toBeCloseTo(990);
    expect(s.maxWind).toBeCloseTo(30);
    expect(s.stormRadius).toBe(200);
    expect(s.isForecast).toBe(true);
  });

  it("恰落在區段起點沿用起點屬性", () => {
    const three = [m(0), m(10), m(20, { isForecast: true })];
    expect(sampleAt(three, 10)!.isForecast).toBe(false);
  });
});
