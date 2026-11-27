"use client";

import { useEffect, useRef, useState } from "react";

const DURATION = 800;
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;

// 只有首次載入時出現的數字從 0 滾起；之後才掛載的（例如切換圖層後新出現的小格）直接顯示。
const INTRO_WINDOW_MS = 1500;
let introStartedAt: number | null = null;
function isIntro(): boolean {
  const now = performance.now();
  if (introStartedAt === null) introStartedAt = now;
  return now - introStartedAt < INTRO_WINDOW_MS;
}

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * 等寬數字顯示；缺值顯示「—」。
 * 數值改變時從目前顯示值滾動到新值（約 800ms），首次載入從 0 滾起。
 * dataKey（資料版本，例如抓取時間）改變且數值不同時閃一下 accent 色；
 * 單純切換圖層造成的數值改變只滾動不閃。開啟 prefers-reduced-motion 時直接跳到新值。
 */
export default function Num({
  value,
  decimals = 1,
  className = "",
  dataKey,
}: {
  value: number | null;
  decimals?: number;
  className?: string;
  dataKey?: string;
}) {
  // 首次載入期間掛載者從 0 起跳，之後掛載者直接顯示數值。
  const [shown, setShown] = useState<number | null>(() =>
    value === null ? null : isIntro() ? 0 : value
  );
  const [flash, setFlash] = useState(0);
  const shownRef = useRef<number | null>(null);
  const prevRef = useRef<{ value: number | null; dataKey?: string } | null>(null);

  useEffect(() => {
    shownRef.current = shown;
  }, [shown]);

  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = { value, dataKey };
    if (value === null) {
      setShown(null);
      return;
    }
    if (prev && prev.value !== null && prev.value !== value && prev.dataKey !== dataKey) {
      setFlash((k) => k + 1);
    }
    const from = shownRef.current ?? value;
    if (prefersReducedMotion() || from === value) {
      setShown(value);
      return;
    }
    const start = performance.now();
    let raf = requestAnimationFrame(function step(now) {
      const t = Math.min(1, (now - start) / DURATION);
      setShown(from + (value - from) * easeOutCubic(t));
      if (t < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  }, [value, dataKey]);

  return (
    <span key={flash} className={`num ${flash ? "num-flash" : ""} ${className}`}>
      {shown === null ? "—" : shown.toFixed(decimals)}
    </span>
  );
}
