"use client";

import { useSyncExternalStore } from "react";

/** 訂閱 CSS media query；SSR 與首次 hydration 一律視為不符合。 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", onChange);
      return () => m.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
}

/** 裝飾性特效（網格、掃描、雷達掃描、過場）只在桌機且未要求減少動態時啟用。 */
export const FX_QUERY = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";
/** 滑鼠準星：桌機且有精確指標（滑鼠）。 */
export const CROSSHAIR_QUERY = "(min-width: 768px) and (pointer: fine)";
