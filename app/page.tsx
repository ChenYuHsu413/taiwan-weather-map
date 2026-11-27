"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { Tornado, TriangleAlert } from "lucide-react";
import type {
  LayerKey,
  Typhoon,
  TyphoonApiResponse,
  WeatherApiResponse,
} from "@/lib/types";
import { buildTyphoonTimeline } from "@/lib/typhoonFrames";
import WeatherLayerControl, { MODES } from "@/components/WeatherLayerControl";
import WeatherSummaryPanel from "@/components/WeatherSummaryPanel";
import WeatherLegend from "@/components/WeatherLegend";
import WarningBanner from "@/components/WarningBanner";
import MobileControls from "@/components/MobileControls";
import RadarControl from "@/components/RadarControl";
import TyphoonTimeline from "@/components/TyphoonTimeline";
import BottomDock from "@/components/BottomDock";
import { WindRunBadge, type WindGrid } from "@/components/WindRunBadge";
import { loadThemePref, saveThemePref, useAccentTheme } from "@/components/useAccentTheme";
import type { ThemePref } from "@/lib/theme";
import { FX_QUERY, useMediaQuery } from "@/components/useMediaQuery";

// Leaflet 依賴 window，需關閉 SSR。
const WeatherMap = dynamic(() => import("@/components/WeatherMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center text-gray-400">
      地圖載入中…
    </div>
  ),
});

// 前端自動重抓氣象資料的間隔。
const REFRESH_MS = 10 * 60 * 1000;

interface UserLoc {
  lat: number;
  lng: number;
}

export default function Home() {
  const [meta, setMeta] = useState<WeatherApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastLoadedAt, setLastLoadedAt] = useState<number | null>(null);

  const [mode, setMode] = useState<LayerKey>("temperature");
  // 目前圖層同步到 URL（?layer=wind）：載入時讀取一次，之後每次切換以 replaceState 寫回。
  const [layerFromUrlRead, setLayerFromUrlRead] = useState(false);
  useEffect(() => {
    const layer = new URLSearchParams(window.location.search).get("layer");
    const match = MODES.find((m) => m.key === layer);
    if (match) setMode(match.key);
    setLayerFromUrlRead(true);
  }, []);
  useEffect(() => {
    if (!layerFromUrlRead) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("layer") === mode) return;
    url.searchParams.set("layer", mode);
    window.history.replaceState(window.history.state, "", url);
  }, [mode, layerFromUrlRead]);
  const [basemap, setBasemap] = useState<"dark" | "osm">("dark");
  const [showCounties, setShowCounties] = useState(true);
  const [showWindStations, setShowWindStations] = useState(false);
  const [showTempLabels, setShowTempLabels] = useState(true);

  // 裝飾特效（桌機、未要求減少動態）。
  const fx = useMediaQuery(FX_QUERY);

  // 地圖實際顯示的圖層：切換時先讓舊圖層淡出（160ms）再換，並掃過一道 accent 掃描線。
  const [mapMode, setMapMode] = useState<LayerKey>(mode);
  const [layerFading, setLayerFading] = useState(false);
  const [scanKey, setScanKey] = useState(0);
  useEffect(() => {
    if (mode === mapMode) return;
    if (!fx) {
      setMapMode(mode);
      return;
    }
    setLayerFading(true);
    setScanKey((k) => k + 1);
    const t = setTimeout(() => {
      setMapMode(mode);
      setLayerFading(false);
    }, 160);
    return () => clearTimeout(t);
  }, [mode, mapMode, fx]);

  // 雷達回波是獨立圖層（與氣溫/雨量互斥），選到它才啟用雷達動畫。
  const showRadar = mode === "radar";
  // 颱風路徑同樣是獨立圖層。
  const showTyphoon = mode === "typhoon";

  const [typhoons, setTyphoons] = useState<Typhoon[] | null>(null);
  const [typhoonLoaded, setTyphoonLoaded] = useState(false);
  // 颱風時間軸：目前顯示時刻（unix ms）與播放狀態。
  const [typhoonTime, setTyphoonTime] = useState<number | null>(null);
  const [typhoonPlaying, setTyphoonPlaying] = useState(false);
  const typhoonTimeline = useMemo(
    () => buildTyphoonTimeline(showTyphoon ? typhoons : null),
    [showTyphoon, typhoons]
  );

  // 雷達動畫
  const [radarData, setRadarData] = useState<{
    host: string;
    frames: { time: number; path: string }[];
  } | null>(null);
  const [radarIdx, setRadarIdx] = useState(0);
  const [radarPlaying, setRadarPlaying] = useState(false);

  const [userLocation, setUserLocation] = useState<UserLoc | null>(null);
  const [locating, setLocating] = useState(false);
  const [locateMsg, setLocateMsg] = useState<string | null>(null);

  // 主題色：自動（依氣溫）／冷／暖，偏好存 localStorage。
  const [themePref, setThemePref] = useState<ThemePref>("auto");
  useEffect(() => setThemePref(loadThemePref()), []);
  const changeThemePref = useCallback((p: ThemePref) => {
    setThemePref(p);
    saveThemePref(p);
  }, []);
  useAccentTheme(meta?.data.features ?? null, userLocation, themePref);

  const loadWeather = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/weather/current");
      const json = (await res.json().catch(() => null)) as WeatherApiResponse | null;
      if (!res.ok || !json?.success) {
        // 502/503 代表後端與氣象署連線失敗或服務暫停，不把原始錯誤字串顯示給使用者。
        if (res.status === 502 || res.status === 503) {
          throw new Error("氣象資料服務暫時無法使用，請稍後再試。");
        }
        throw new Error(json?.error || `伺服器回應 ${res.status}`);
      }
      setMeta(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "載入失敗");
    } finally {
      setLoading(false);
      setLastLoadedAt(Date.now());
    }
  }, []);

  useEffect(() => {
    loadWeather();
  }, [loadWeather]);

  // 每 10 分鐘自動重抓；頁面隱藏時暫停，回到頁面時若已過期立即抓。
  useEffect(() => {
    if (lastLoadedAt === null) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      clearTimeout(timer);
      if (document.hidden) return;
      const wait = lastLoadedAt + REFRESH_MS - Date.now();
      if (wait <= 0) loadWeather();
      else timer = setTimeout(loadWeather, wait);
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [lastLoadedAt, loadWeather]);

  // 開啟颱風圖層時抓取官方分析與預報路徑。
  useEffect(() => {
    if (!showTyphoon) return;
    let cancelled = false;
    setTyphoonLoaded(false);
    fetch("/api/typhoon", { cache: "no-store" })
      .then((r) => r.json() as Promise<TyphoonApiResponse>)
      .then((j) => {
        if (cancelled) return;
        setTyphoons(j.success ? j.typhoons : []);
        setTyphoonLoaded(true);
      })
      .catch(() => {
        if (cancelled) return;
        setTyphoons([]);
        setTyphoonLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [showTyphoon]);

  // 開啟雷達時抓取影格清單（過去約 2 小時、每 10 分鐘一張）。
  useEffect(() => {
    if (!showRadar) return;
    let cancelled = false;
    fetch("https://api.rainviewer.com/public/weather-maps.json")
      .then((r) => r.json())
      .then((j) => {
        const past: { time: number; path: string }[] = j?.radar?.past ?? [];
        if (!cancelled && j.host && past.length) {
          setRadarData({ host: j.host, frames: past });
          setRadarIdx(past.length - 1); // 停在最新一張，預設不播放
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [showRadar]);

  // 播放：循環切換影格。
  useEffect(() => {
    if (!showRadar || !radarPlaying || !radarData) return;
    const frameCount = radarData.frames.length;
    const timer = setInterval(() => {
      setRadarIdx((i) => (i + 1) % frameCount);
    }, 600);
    return () => clearInterval(timer);
  }, [showRadar, radarPlaying, radarData]);

  // 時間軸資料更新時，落點回到「現在」（目前中心）並停止播放。
  useEffect(() => {
    setTyphoonPlaying(false);
    setTyphoonTime(typhoonTimeline ? typhoonTimeline.tCurrent : null);
  }, [typhoonTimeline]);

  // 颱風播放：以連續時間平滑前進，整段約 14 秒跑完後循環。
  useEffect(() => {
    if (!typhoonPlaying || !typhoonTimeline) return;
    const { tMin, tMax } = typhoonTimeline;
    const span = tMax - tMin;
    if (span <= 0) return;
    const stepMs = 80;
    const inc = (span * stepMs) / 14000;
    const timer = setInterval(() => {
      setTyphoonTime((t) => {
        const next = (t ?? tMin) + inc;
        return next > tMax ? tMin : next;
      });
    }, stepMs);
    return () => clearInterval(timer);
  }, [typhoonPlaying, typhoonTimeline]);

  // 風場格點（由風場圖層載入後回報），供 dock 顯示資料來源。
  const [windGrid, setWindGrid] = useState<WindGrid | null>(null);

  // 時間軸區塊：雷達／颱風圖層才有；無颱風時顯示提示。
  let timelineSlot: React.ReactNode = null;
  if (showRadar && radarData) {
    timelineSlot = (
      <div className="w-[min(380px,80vw)]">
        <RadarControl
          frames={radarData.frames}
          idx={radarIdx}
          playing={radarPlaying}
          onTogglePlay={() => setRadarPlaying((p) => !p)}
          onSeek={(i) => {
            setRadarPlaying(false);
            setRadarIdx(i);
          }}
        />
      </div>
    );
  } else if (showTyphoon && typhoonTimeline && typhoonTime !== null) {
    timelineSlot = (
      <div className="w-[min(400px,80vw)]">
        <TyphoonTimeline
          timeline={typhoonTimeline}
          time={typhoonTime}
          playing={typhoonPlaying}
          onTogglePlay={() => setTyphoonPlaying((p) => !p)}
          onSeek={(t) => {
            setTyphoonPlaying(false);
            setTyphoonTime(t);
          }}
        />
      </div>
    );
  } else if (showTyphoon && typhoonLoaded) {
    timelineSlot = (
      <div className="flex items-center gap-2 whitespace-nowrap text-sm text-gray-300">
        <Tornado size={16} strokeWidth={1.75} className="text-accent" />
        目前中央氣象署無正在追蹤的颱風
      </div>
    );
  }

  const handleLocate = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setLocateMsg("此瀏覽器不支援定位功能");
      return;
    }
    setLocating(true);
    setLocateMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setLocateMsg(null);
        setLocating(false);
      },
      (err) => {
        setLocating(false);
        setLocateMsg(
          err.code === err.PERMISSION_DENIED
            ? "已拒絕定位權限，可於瀏覽器設定開啟"
            : "無法取得您的位置"
        );
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden">
      {/* 地圖層 */}
      <div className={`fx-layer absolute inset-0 ${fx ? "fx-grid" : ""} ${layerFading ? "is-fading" : ""}`}>
        {meta && (
          <WeatherMap
            data={meta.data}
            mode={mapMode}
            basemap={basemap}
            showCounties={showCounties}
            showWindStations={showWindStations}
            showTempLabels={showTempLabels}
            radar={
              mapMode === "radar" && radarData
                ? {
                    host: radarData.host,
                    frames: radarData.frames,
                    idx: radarIdx,
                  }
                : null
            }
            typhoons={mapMode === "typhoon" ? typhoons : null}
            typhoonTime={mapMode === "typhoon" ? typhoonTime : null}
            userLocation={userLocation}
            onWindGrid={setWindGrid}
          />
        )}
      </div>

      {/* 裝飾：雷達掃描扇形、圖層切換掃描線（僅桌機、未要求減少動態） */}
      {fx && mapMode === "radar" && <div className="fx-sweep" />}
      {fx && scanKey > 0 && (
        <div key={scanKey} className="fx-scan" onAnimationEnd={() => setScanKey(0)} />
      )}

      {/* 載入 / 錯誤覆蓋層 */}
      {loading && !meta && (
        <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-gray-950/70">
          <div className="glass px-6 py-4 text-gray-200">
            正在取得中央氣象署即時資料…
          </div>
        </div>
      )}
      {error && !loading && !meta && (
        <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-gray-950/70">
          <div className="glass max-w-sm px-6 py-5 text-center">
            <TriangleAlert size={28} strokeWidth={1.75} className="mx-auto mb-2 text-amber-300" />
            <div className="mb-1 font-semibold text-gray-100">
              無法載入氣象資料
            </div>
            <div className="mb-4 text-sm text-gray-400">{error}</div>
            <button
              onClick={loadWeather}
              className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-slate-950 hover:brightness-110"
            >
              重試
            </button>
          </div>
        </div>
      )}

      {/* 頂部中央：天氣特報 pill（NCDR CAP 爬蟲成果） */}
      <div className="pointer-events-none absolute left-1/2 top-4 z-[950] flex -translate-x-1/2 justify-center">
        <WarningBanner />
      </div>

      {/* 左上：摘要卡（桌機），可收合成 pill */}
      {meta && (
        <div className="absolute left-4 top-4 z-[900] hidden md:block">
          <WeatherSummaryPanel meta={meta} mode={mode} typhoons={showTyphoon ? typhoons : null} />
        </div>
      )}

      {/* 右側：圖層 icon rail（桌機） */}
      <div className="absolute right-4 top-4 z-[900] hidden md:block">
        <WeatherLayerControl
          mode={mode}
          onModeChange={setMode}
          basemap={basemap}
          onBasemapChange={setBasemap}
          showCounties={showCounties}
          onToggleCounties={setShowCounties}
          showWindStations={showWindStations}
          onToggleWindStations={setShowWindStations}
          showTempLabels={showTempLabels}
          onToggleTempLabels={setShowTempLabels}
          onLocate={handleLocate}
          locating={locating}
          locateMsg={userLocation ? null : locateMsg}
          themePref={themePref}
          onThemePrefChange={changeThemePref}
        />
      </div>

      {/* 底部置中：dock（桌機）——更新時間 + 時間軸／圖例 */}
      {meta && (
        <div className="absolute bottom-4 left-1/2 z-[900] hidden max-w-[calc(100vw-200px)] -translate-x-1/2 md:block">
          <BottomDock
            updatedAt={meta.updatedAt}
            nextUpdateAt={lastLoadedAt === null ? null : lastLoadedAt + REFRESH_MS}
            onRefresh={loadWeather}
            refreshing={loading}
            error={error}
          >
            {timelineSlot}
            {mode === "wind" && windGrid && <WindRunBadge grid={windGrid} />}
            <WeatherLegend mode={mode} bare wide={!timelineSlot} />
          </BottomDock>
        </div>
      )}

      {/* 手機：時間軸／風場標籤堆在底部控制列上方 */}
      {(timelineSlot || (mode === "wind" && windGrid)) && (
        <div className="glass pointer-events-auto absolute bottom-[132px] left-1/2 z-[900] w-[min(92vw,460px)] -translate-x-1/2 px-4 py-3 md:hidden">
          {timelineSlot ?? (windGrid && <WindRunBadge grid={windGrid} />)}
        </div>
      )}

      {/* 手機版控制層（md 以下） */}
      {meta && (
        <MobileControls
          meta={meta}
          typhoons={showTyphoon ? typhoons : null}
          mode={mode}
          onModeChange={setMode}
          basemap={basemap}
          onBasemapChange={setBasemap}
          showCounties={showCounties}
          onToggleCounties={setShowCounties}
          showWindStations={showWindStations}
          onToggleWindStations={setShowWindStations}
          showTempLabels={showTempLabels}
          onToggleTempLabels={setShowTempLabels}
          onLocate={handleLocate}
          locating={locating}
          locateMsg={locateMsg}
          userLocation={userLocation}
          onRefresh={loadWeather}
          themePref={themePref}
          onThemePrefChange={changeThemePref}
        />
      )}
    </main>
  );
}
