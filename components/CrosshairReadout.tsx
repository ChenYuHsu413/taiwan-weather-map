"use client";

import { useEffect, useMemo, useRef } from "react";
import { useMap } from "react-leaflet";
import type L from "leaflet";
import * as turf from "@turf/turf";
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from "geojson";
import type { LayerKey, WeatherFeature } from "@/lib/types";
import { idwAt, idwPoints } from "@/lib/idw";
import { interpolateGridWind, type WindGrid } from "./WindParticleLayer";
import { CROSSHAIR_QUERY, useMediaQuery } from "./useMediaQuery";

type Sampler = (lat: number, lng: number) => string | null;

/** 陸地判斷（與填色場一樣只在陸地上顯示內插值）：先比 bbox 再做點在多邊形內。 */
function landTester(counties: FeatureCollection | null): (lng: number, lat: number) => boolean {
  if (!counties) return () => true;
  const polys = counties.features
    .filter((f) => f.geometry.type === "Polygon" || f.geometry.type === "MultiPolygon")
    .map((f) => ({ f: f as Feature<Polygon | MultiPolygon>, bbox: turf.bbox(f) }));
  return (lng, lat) => {
    const pt = turf.point([lng, lat]);
    return polys.some(
      ({ f, bbox }) =>
        lng >= bbox[0] && lng <= bbox[2] && lat >= bbox[1] && lat <= bbox[3] &&
        turf.booleanPointInPolygon(pt, f)
    );
  };
}

function buildSampler(
  mode: LayerKey,
  features: WeatherFeature[],
  counties: FeatureCollection | null,
  windGrid: WindGrid | null
): Sampler {
  if (mode === "temperature" || mode === "precipitation") {
    const pts = idwPoints(features, mode);
    if (pts.val.length < 3) return () => null;
    const onLand = landTester(counties);
    const [label, unit] = mode === "temperature" ? ["氣溫", "°C"] : ["雨量", "mm"];
    return (lat, lng) =>
      onLand(lng, lat) ? `${label} ${idwAt(pts, lng, lat).toFixed(1)} ${unit}` : null;
  }
  if (mode === "wind" && windGrid) {
    return (lat, lng) => {
      const w = interpolateGridWind(lng, lat, windGrid);
      return w ? `風速 ${w.speed.toFixed(1)} m/s` : null;
    };
  }
  return () => null;
}

/**
 * 滑鼠準星：細十字線跟隨游標，旁邊顯示經緯度與目前圖層在該點的數值
 * （氣溫／雨量為 IDW 內插、風場為 GFS 格點雙線性內插）。
 * 直接操作 DOM 並以 requestAnimationFrame 節流，不觸發 React 重繪。
 */
export default function CrosshairReadout({
  mode,
  features,
  counties,
  windGrid,
}: {
  mode: LayerKey;
  features: WeatherFeature[];
  counties: FeatureCollection | null;
  windGrid: WindGrid | null;
}) {
  const map = useMap();
  const enabled = useMediaQuery(CROSSHAIR_QUERY);
  const sampler = useMemo(
    () => buildSampler(mode, features, counties, windGrid),
    [mode, features, counties, windGrid]
  );
  const samplerRef = useRef(sampler);
  useEffect(() => {
    samplerRef.current = sampler;
  }, [sampler]);

  useEffect(() => {
    if (!enabled) return;
    const container = map.getContainer();
    const root = document.createElement("div");
    root.className = "crosshair";
    root.innerHTML =
      '<div class="crosshair-h"></div><div class="crosshair-v"></div>' +
      '<div class="crosshair-readout"><span class="cr-coord"></span><span class="cr-val"></span></div>';
    container.appendChild(root);
    const h = root.children[0] as HTMLElement;
    const v = root.children[1] as HTMLElement;
    const readout = root.children[2] as HTMLElement;
    const coord = readout.children[0] as HTMLElement;
    const val = readout.children[1] as HTMLElement;

    let raf = 0;
    let last: { x: number; y: number } | null = null;

    const render = () => {
      raf = 0;
      if (!last) return;
      const { x, y } = last;
      h.style.transform = `translateY(${y}px)`;
      v.style.transform = `translateX(${x}px)`;
      const ll = map.containerPointToLatLng([x, y]);
      coord.textContent = `${ll.lat.toFixed(3)}°N  ${ll.lng.toFixed(3)}°E`;
      const text = samplerRef.current(ll.lat, ll.lng);
      val.textContent = text ?? "";
      val.style.display = text ? "" : "none";
      // 靠近右／下緣時讀數翻到游標另一側。
      const flipX = x > container.clientWidth - 200;
      const flipY = y > container.clientHeight - 60;
      readout.style.transform = `translate(${flipX ? x - 14 : x + 14}px, ${flipY ? y - 14 : y + 14}px) translate(${flipX ? "-100%" : "0"}, ${flipY ? "-100%" : "0"})`;
    };

    const onMove = (e: L.LeafletMouseEvent) => {
      // 游標在 popup 上時隱藏，避免干擾閱讀。
      const target = e.originalEvent.target as HTMLElement | null;
      if (target?.closest(".leaflet-popup")) {
        root.style.opacity = "0";
        return;
      }
      last = { x: e.containerPoint.x, y: e.containerPoint.y };
      root.style.opacity = "1";
      if (!raf) raf = requestAnimationFrame(render);
    };
    const onOut = () => {
      last = null;
      root.style.opacity = "0";
    };

    map.on("mousemove", onMove);
    // 開啟 popup 或游標離開地圖時隱藏。
    map.on("mouseout popupopen", onOut);
    return () => {
      map.off("mousemove", onMove);
      map.off("mouseout popupopen", onOut);
      if (raf) cancelAnimationFrame(raf);
      root.remove();
    };
  }, [map, enabled]);

  return null;
}
