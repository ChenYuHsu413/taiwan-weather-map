import { describe, expect, it } from "vitest";
import { accentColor, accentOklch, themeTemperature } from "./theme";

describe("accentOklch", () => {
  it("色票點精確命中", () => {
    expect(accentColor(15)).toBe("oklch(0.8 0.13 200)");
    expect(accentColor(18.75)).toBe("oklch(0.76 0.12 240)");
    expect(accentColor(22.5)).toBe("oklch(0.74 0.11 295)");
    expect(accentColor(26.25)).toBe("oklch(0.72 0.15 25)");
    expect(accentColor(30)).toBe("oklch(0.79 0.16 65)");
  });

  it("超出範圍取端點", () => {
    expect(accentColor(-5)).toBe(accentColor(15));
    expect(accentColor(40)).toBe(accentColor(30));
  });

  it("L、C 線性內插", () => {
    const m = accentOklch(16.875); // 15 與 18.75 中點
    expect(m.l).toBeCloseTo(0.78);
    expect(m.c).toBeCloseTo(0.125);
    expect(m.h).toBeCloseTo(220);
  });

  it("色相走最短角度：295 → 25 經過 0，而非往回繞 270 度", () => {
    const m = accentOklch((22.5 + 26.25) / 2);
    expect(m.h).toBeCloseTo(340);
    const near = accentOklch(26);
    expect(near.h).toBeGreaterThan(0);
    expect(near.h).toBeLessThan(25);
  });

  it("非數值取低溫端點", () => {
    expect(accentColor(Number.NaN)).toBe(accentColor(15));
  });
});

describe("themeTemperature", () => {
  it("冷／暖固定端點，自動沿用實際溫度", () => {
    expect(themeTemperature("cool", 28)).toBe(15);
    expect(themeTemperature("warm", 10)).toBe(30);
    expect(themeTemperature("auto", 21.3)).toBe(21.3);
    expect(themeTemperature("auto", null)).toBeNull();
  });
});
