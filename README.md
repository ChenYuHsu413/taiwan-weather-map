# 台灣即時氣象視覺化地圖

類 Windy 風格的台灣即時氣象地圖，但**沒有使用 Windy 的 API、圖磚、資料或內嵌服務**。本專案的重點是自行整合公開氣象資料，並用 Leaflet、Canvas、IDW 內插與 NOAA GFS 風場格點，實作出接近 Windy 的平滑填色與粒子風場視覺。主要資料來源為**中央氣象署開放資料平台 API**；後端負責抓取、清洗、快取並轉成乾淨 GeoJSON，前端呈現測站、氣溫/雨量填色場、風向箭頭、雷達動畫、天氣特報與縣市界線。

## 核心亮點：未使用 Windy，自行實作類 Windy 視覺

這不是把 Windy 嵌進網頁，而是從資料取得、格式轉換、空間內插到前端動畫都自行完成：

- **沒有依賴 Windy**：未使用 Windy API、Windy 圖磚、Windy 資料或 iframe/embed。
- **平滑氣象填色場**：將 CWA 離散測站資料透過 IDW 內插成連續色階，再裁切到台灣陸地範圍，呈現接近專業氣象圖層的視覺效果。
- **粒子風場動畫**：使用 NOAA GFS 10m u/v 風場格點，前端以 Canvas 繪製流線粒子，做出類似 Windy 的動態風場。
- **完整資料管線**：後端包含 API 抓取、資料清洗、Postgres 快取、天氣特報爬蟲與 fallback；前端則負責互動地圖、圖層控制、動畫與響應式儀表板。

## Demo

![台灣即時氣象視覺化地圖 — 氣溫填色場與測站](docs/screenshot.png)

線上展示：https://taiwan-weather-map.vercel.app/

## 技術棧

Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS · Leaflet / React Leaflet · turf.js

## 關於 Windy 風格的實作

本專案**沒有使用 Windy 的 API、資料、圖磚或任何 Windy 內嵌服務**；「類 Windy」指的是視覺與互動體驗的參考，而不是套用 Windy 服務。實際做法如下：

- **地圖引擎**：使用 Leaflet / React Leaflet 呈現互動地圖、圖層切換、測站 popup、使用者定位與縣市邊界。
- **即時測站資料**：使用中央氣象署 CWA 開放資料 API（`O-A0003-001` 優先，`O-A0001-001` fallback），後端統一清洗成 GeoJSON，並以 10 分鐘快取降低外部 API 壓力。
- **平滑氣溫/雨量場**：前端在 [InterpolatedField.tsx](components/InterpolatedField.tsx) 用逐像素 IDW（Inverse Distance Weighting）把離散測站值內插成連續點陣，再用縣市/陸地 polygon 裁切，以 `ImageOverlay` 疊到地圖上，做出接近 Windy 的平滑漸層效果。
- **粒子風場動畫**：使用 NOAA GFS 0.25° 的 10m `UGRD` / `VGRD` 風場格點。後端 `GET /api/wind`（[lib/gfs-wind.ts](lib/gfs-wind.ts) + [lib/wind-cache.ts](lib/wind-cache.ts)）自動挑最接近現在的 cycle / 預報時距、從 NOMADS 下載並解 GRIB2，結果快取在記憶體與 Neon Postgres；前端 [WindParticleLayer.tsx](components/WindParticleLayer.tsx) 讀取後做雙線性內插並以 Canvas 粒子流線呈現。API 完全失敗才退回靜態備援檔 [gfs-wind.json](public/data/gfs-wind.json)，連它也沒有時才用 CWA 測站風速/風向 IDW。
- **展示範圍調校**：風場圖層刻意限制縮放與拖曳範圍；粒子改用全程冷色系（藍→淡青，不含暖色端）並對高速流做軟上限壓縮，避免海上強風出現又快又暖、過度誇張的視覺，也避免使用者拖到格點邊界。
- **投影對齊**：填色點陣繪製時使用 Web Mercator / 反 Mercator 換算，和 Leaflet 的投影一致，避免海岸線附近出現系統性偏移。
- **雷達動畫**：地圖上的雷達動畫使用 RainViewer 免費 XYZ 圖磚。RainViewer 和底圖同為 Web Mercator，因此比 CWA 靜態 PNG `imageOverlay` 更容易精準對齊；播放控制則透過預載多個 `TileLayer`，切換 opacity 形成回放動畫。
- **天氣特報爬蟲**：後端爬取 NCDR 民生示警平台的公開 CAP Atom feed（免授權碼），自行解析出中央氣象署的天氣特報、寫入資料庫，前端再以頂部橫幅顯示目前生效中的特報。詳見下方「資料來源與爬蟲」。

需求最早先與 ChatGPT 討論並整理成 [氣象資料網站建議.pdf](docs/氣象資料網站建議.pdf)，再把整理後的 prompt 交給 Claude 進行開發。Claude 開發過程中的原始 prompt 與 agent 回應整理在 [claude-prompts.md](docs/claude-prompts.md)。

## 快速開始

```bash
# 1. 安裝依賴
npm install

# 2. 設定環境變數：複製範例並填入你的 CWA 授權碼
copy .env.local.example .env.local   # Windows
# cp .env.local.example .env.local   # macOS/Linux

# 3. 編輯 .env.local，填入 CWA_API_KEY

# 4. 啟動開發伺服器
npm run dev
# 開啟 http://localhost:3000
```

生產環境：`npm run build` 後 `npm run start`。

單元測試：`npm test`（vitest）。[.github/workflows/ci.yml](.github/workflows/ci.yml) 會在 push / PR 時依序跑 lint、`tsc --noEmit`、測試與 build。

## 環境變數（`.env.local`）

| 變數 | 說明 | 預設 |
| --- | --- | --- |
| `CWA_API_KEY` | 中央氣象署授權碼（**必填**）。於 https://opendata.cwa.gov.tw/ 註冊後取得 | — |
| `CWA_PRIMARY_DATASET` | 主要資料集 | `O-A0003-001` |
| `CWA_FALLBACK_DATASET` | 備援資料集 | `O-A0001-001` |
| `WEATHER_CACHE_TTL_SECONDS` | 快取存活秒數 | `600`（10 分鐘） |
| `POSTGRES_URL` | Neon / Vercel Postgres 連線字串。**部署到 Vercel 時由 Neon 整合自動注入**；本機開發填 Neon 的 Pooled 連線字串。亦相容 `DATABASE_URL` | 由 Neon 整合提供 |
| `CRON_SECRET` | `GET /api/wind?refresh=1`（排程預熱風場快取）的驗證密鑰，需帶 `Authorization: Bearer <CRON_SECRET>`。GitHub Actions 的 repo Secret 要設同一個值 | — |
| `GFS_WIND_CACHE_TTL_SECONDS` | 風場快取視為新鮮的秒數，超過才重抓 NOMADS | `10800`（3 小時） |
| `TYPHOON_STALE_HOURS` | 颱風最後一筆分析點距今超過此時數即不顯示（避免已消散颱風殘留） | `24` |

> API key 只在後端使用，不會傳到前端。`.env.local` 已被 `.gitignore` 排除。

## 架構

```
app/
  page.tsx                       首頁（狀態管理、定位、版面）
  api/weather/current/route.ts   GET：回傳 GeoJSON + summary
  api/weather/history/route.ts   GET：單一測站歷史時序（?stationId=&limit=）
  api/warnings/route.ts          GET：目前生效中的天氣特報（NCDR CAP 爬蟲）
  api/typhoon/route.ts           GET：颱風分析與預報路徑（CWA W-C0034-005）
  api/wind/route.ts              GET：NOAA GFS 風場格點（記憶體 + Postgres 快取，?refresh=1 強制重抓）
lib/
  cwa.ts               CWA API client（timeout、錯誤處理、primary/fallback）
  weather-transform.ts 原始 JSON → 統一 GeoJSON（缺值轉 null、去重、座標驗證）
  weather-summary.ts   全台摘要統計
  weather-cache.ts     10 分鐘快取（記憶體 + Postgres + stale 回退）
  weather-store.ts     Postgres 儲存：寫快照 + 逐站時序、讀最新、查歷史
  db.ts                Postgres（Neon）連線 + schema
  warnings.ts          天氣特報爬蟲：抓 NCDR CAP feed → 解析 → 寫 DB → 讀生效中
  gfs-wind.ts          NOAA GFS：挑選 cycle / 預報時距、NOMADS 下載、GRIB2 解碼（純函式）
  wind-cache.ts        風場快取：記憶體 → gfs_wind_cache 表 → 重抓 → 舊資料 / 靜態檔備援
  color-scale.ts       氣溫/風速/濕度/雨量色階
  types.ts             TypeScript 型別
components/
  WeatherMap.tsx           Leaflet 地圖（底圖切換、markers、風向箭頭、縣市界線、定位、雷達圖層）
  InterpolatedField.tsx    逐像素 IDW 內插填色場（氣溫/雨量，類 Windy 平滑漸層，裁切到陸地）
  WindParticleLayer.tsx    讀 /api/wind 的 GFS 格點做粒子風場動畫；角落顯示 run / 更新時間，過時警示
  WarningBanner.tsx        天氣特報橫幅（NCDR CAP 爬蟲成果，頂部顯示）
  WeatherLayerControl.tsx  桌機圖層切換（含雷達）+ 縣市界線/氣溫標籤開關 + 底圖 + 定位按鈕
  MobileControls.tsx       手機版控制層（底部圖層列 + 摘要/圖例/設定 bottom sheet）
  WeatherSummaryPanel.tsx  左上摘要面板
  WeatherStationPopup.tsx  測站 popup 內容
  WeatherLegend.tsx        圖例
public/data/taiwan-counties.geojson  縣市界線（見下方來源）
```

## 資料流與快取

1. 前端呼叫 `GET /api/weather/current`。
2. 後端檢查快取：**未超過 10 分鐘 → 直接回傳快取**（記憶體優先，其次 Postgres 最新快照）。
3. 超過或無快取 → 呼叫 CWA `O-A0003-001`。若失敗或有效測站 < 30 筆 → fallback 到 `O-A0001-001`。
4. 清洗 → 轉 GeoJSON → 寫入 Postgres（一筆快照 + 逐站時序觀測）→ 回傳。
5. 外部 API 失敗但有舊快取 → 回傳舊快取並標示 `stale: true`（前端摘要面板顯示「舊資料」提示）。

快取採 in-flight 去重，避免多個請求同時打 CWA。資料持久化到 **Neon Postgres**（透過 Vercel Storage 整合連結，連線字串自動注入為 `POSTGRES_URL`/`DATABASE_URL`）；本機與線上連同一個雲端資料庫。因為是託管型共享 DB，冷啟動或換 serverless 執行個體後仍能讀回最新/舊快照，不像先前的 `/tmp` SQLite 會在換實例時遺失——這也是讓「使用者請求只讀 DB、不再同步卡在 CWA 而回 502」得以成立的關鍵。

### 踩坑紀錄：Vercel Data Cache 會吃掉 `@vercel/postgres` 的查詢結果

上線後發現一個很難察覺的問題：**每個 serverless 冷實例都讀不到資料庫裡的新資料**，但寫入正常、log 也沒有任何錯誤。原因是 `@vercel/postgres` 的 `sql` 標籤模板走 Neon 的 **HTTP** 介面（內部就是 `fetch`），而 Next.js 會攔截 `fetch` 並把回應存進 **Vercel Data Cache**——那層快取跨實例共享且持久，於是「同一句 SQL」永遠回傳第一次執行時的結果。以風場為例：表剛建好、還沒寫入資料時查過一次，「0 筆」這個回應就被快取，之後每個冷實例都以為資料庫是空的而重抓 NOMADS。

診斷方式是在同一個請求裡用不同讀法查同一張表比對：`sql` 回傳的是各種過期結果，而走 WebSocket 的 `db.connect()` 永遠正確。修法是在每個會用到 `sql` 的 route 加上 `export const fetchCache = "force-no-store"`。注意 `dynamic = "force-dynamic"` **擋不住**這件事——它管的是路由本身是否被靜態化，不是路由內部發出的 fetch。

## 資料來源與爬蟲

- **主要來源（官方 API）**：所有測站資料來自 CWA 開放資料 API（`O-A0003-001` / `O-A0001-001`）。
- **底圖**：深色底圖用 [Esri World Dark Gray Base](https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer)（免 API key，原生最高 z16，attribution「Tiles © Esri — Esri, DeLorme, NAVTEQ」）；街道圖用 OpenStreetMap 標準圖磚。原本的 CARTO dark_all 自 2026 年 8 月起 raster 圖磚必須帶 API key，否則加上「API KEY REQUIRED」浮水印，故已移除對 CARTO 的依賴。
- **雷達動畫（地圖圖層）**：使用 [RainViewer](https://www.rainviewer.com/) 免費雷達圖磚（標準 XYZ tiles）。圖磚與底圖同為 Web Mercator，**天生正確對齊**。前端向 `api.rainviewer.com` 取過去約 2 小時的影格清單（每 10 分一格），預載各影格 `TileLayer` 並依索引切換 opacity 播放（切換瞬間完成、無閃爍）；底部控制列可播放/暫停與拖曳時間軸。
- **颱風路徑（地圖圖層）**：CWA 颱風路徑預報 `W-C0034-005`（[lib/typhoon.ts](lib/typhoon.ts) + `GET /api/typhoon`）。官方分析（過去軌跡＋目前中心）與各時距預報路徑、70% 機率誤差圈、七級／十級風暴風半徑、移動方位與速度。前端 [lib/typhoonFrames.ts](lib/typhoonFrames.ts) 將分析＋預報點攤平為統一時間軸並在任意時刻**線性內插**颱風狀態。
- **天氣特報爬蟲（NCDR CAP feed）**：[lib/warnings.ts](lib/warnings.ts) + `GET /api/warnings`。詳見下方「爬蟲 + 資料庫展示」。

### 爬蟲 + 資料庫展示

為了展示課堂要求的「網站爬蟲 + 資料庫」，本專案爬取**中央氣象署的天氣特報**並以頂部橫幅顯示。刻意選用官方 API 以外的網站來源，才是真正的「爬蟲」。流程如下：

1. 後端向 NCDR 民生示警公開資料平台抓取整包 CAP Atom feed：`https://alerts.ncdr.nat.gov.tw/RssAtomFeed.ashx`（公開 XML、免授權碼）。
2. 自行解析 XML，以 `<author><name>中央氣象署</name>` 篩出氣象署示警，取出事件類型、特報全文（`summary`）、生效/失效時間（`cap:effective` / `cap:expires`）與 CAP 連結。
3. 解析結果批次 upsert 寫入 Postgres 的 `weather_warnings` 表（以單則示警 id 為主鍵，重複抓取即更新）。
4. `GET /api/warnings` 從資料庫讀出**目前仍生效中**（`expires > now()`）的特報，前端 [WarningBanner.tsx](components/WarningBanner.tsx) 以頂部橫幅顯示；無特報時顯示「目前全台無生效中的天氣特報」。
5. 結果以 10 分鐘記憶體快取（該來源限制 3 秒存取間隔，快取可避免頻繁請求）；若爬取失敗，改讀資料庫中的最後狀態並標示 `stale`（失敗結果只快取 60 秒以盡快重試），不讓前端中斷。前端橫幅收合時會以小標籤列出目前的特報類型（如高溫、降雨、強風）。

> Vercel 注意事項：資料寫入 **Neon Postgres**（於 Vercel 專案的 Storage 分頁連結 Neon 後自動注入連線字串），跨 serverless 實例共享且永久保存，不再受 `/tmp` 暫存空間「換實例即遺失」的限制。

## 縣市 GeoJSON 來源

已放置於 `public/data/taiwan-counties.geojson`（來源：[g0v/twgeojson](https://github.com/g0v/twgeojson)，`twCounty2010.geo.json`，經 mapshaper 簡化至 ~400KB，屬性欄位 `COUNTYNAME`）。若要更新，下載後放到同一路徑即可。

## 已完成項目

- [x] `/api/weather/current` 取得 CWA 資料（primary + fallback）
- [x] 後端 10 分鐘快取（記憶體 + Postgres）+ stale 舊資料回退
- [x] 原始資料清洗轉 GeoJSON（缺值 `-99`/`""`/`T` 處理、去重、座標驗證）
- [x] Postgres 時序儲存：每次抓取 append 逐站觀測 → 累積歷史（`/api/weather/history`）
- [x] Leaflet 地圖含台灣本島與離島初始視角
- [x] 測站 marker + 點擊 popup（完整欄位，深色主題）
- [x] 氣溫：逐像素 IDW 平滑填色場（填滿本島、山區內插補值）+ 分級數字標籤（縮太小時自動隱藏、放大看各站、中間看縣市均溫；另有「氣溫數字標籤」開關可手動隱藏，只留填色場）
- [x] 雨量：逐像素 IDW 平滑填色（類 Windy，只填有雨陸地）+ 色帶圖例（不顯示測站點）
- [x] 風向箭頭（依 windDirection 旋轉、依 windSpeed 上色）
- [x] 粒子風場動畫：優先使用 NOAA GFS 10m u/v 格點風場，前端雙線性內插後以 Canvas 粒子流線呈現類 Windy 的風場視覺；若格點資料失敗才退回 CWA 測站 IDW 近似
- [x] 風場自動更新：`/api/wind` 依現在時間挑最接近的 GFS cycle / 預報時距，3 小時快取（記憶體 + Postgres `gfs_wind_cache`），GitHub Actions 每 6 小時預熱；圖層角落顯示「GFS 09/03 06Z +6h」與更新時間，資料超過 12 小時提示可能過時
- [x] 濕度色階圖層
- [x] 天氣（陰晴）示意圖層：每縣市取多數測站的天氣現象，以 emoji 徽章（☀️/⛅/☁️/🌧️/⛈️/🌫️）標在縣市代表位置
- [x] 底圖切換：深色（Esri World Dark Gray）↔ OpenStreetMap 街道圖
- [x] 縣市界線 + hover 高亮 + 點擊 zoom
- [x] 雷達回波：獨立圖層選項（與氣溫/雨量互斥，選它才播放動畫），RainViewer 圖磚，過去約 2 小時每 10 分一格；預設暫停於最新影格，可播放/暫停/拖曳時間軸；原生只取到 z7 再放大，避免外海「Zoom Level Not Supported」破圖
- [x] 颱風路徑（獨立圖層）：CWA 官方分析＋預報路徑（`W-C0034-005`），過去軌跡、預報不確定錐（各報 70% 機率圈以 turf 聯集成連續錐）、雙暴風圈（七級／十級風）、強度分級上色（熱帶低壓→輕→中→強颱）、中心強度徽章（風速／氣壓／移動／分析時間）；預報點以絕對時刻標示（`7/10 08時`）。**可播放時間軸**：連續時間滑桿沿路徑平滑內插移動颱風中心，中心脈動光暈、已行經亮軌、暴風圈隨強度脹縮、顏色隨內插強度即時變化
- [x] 天氣特報爬蟲 + Postgres：爬 NCDR CAP feed → 解析中央氣象署特報 → 寫入 `weather_warnings` 表 → 頂部橫幅顯示目前生效中的特報（`/api/warnings`）
- [x] 使用者定位（Geolocation）+ turf 判斷所在縣市並高亮
- [x] 摘要面板（最高/最低溫、最大雨量、最大風速、測站數、更新時間、資料來源、本次讀取來源：即時 API / 資料庫 / 舊資料）
- [x] loading / API 錯誤 / 定位失敗的友善提示
- [x] 深色 dashboard 風格、響應式
- [x] 手機版介面重排：地圖優先，底部橫向圖層切換列 + 摘要/圖例/設定 bottom sheet（桌機維持四角浮動面板）

## 尚未完成 / 後續可擴充

- [ ] 測站搜尋 / 篩選
- [ ] 單元測試（transform 邏輯已用臨時腳本驗證通過，尚未納入正式 test suite）

## 重要備註：CWA 欄位對應

`lib/cwa.ts` 與 `lib/weather-transform.ts` 依照 **CWA 新版（2023 後）測站 API 結構**（`records.Station[]`、`WeatherElement.AirTemperature` 等）撰寫，並已用合成資料驗證清洗邏輯。若實際 API 回傳欄位名稱有出入，**只需調整 `lib/weather-transform.ts` 的欄位取值**，其餘各層不受影響。
## NOAA GFS 風場格點（自動更新）

風場粒子動畫使用 **NOAA GFS 0.25°** 的 10m UGRD / VGRD 格點資料，由後端 `GET /api/wind` 自動更新，不再依賴手動產生的靜態檔。流程如下：

1. 前端 [components/WindParticleLayer.tsx](components/WindParticleLayer.tsx) 呼叫 `GET /api/wind`。
2. [lib/wind-cache.ts](lib/wind-cache.ts) 檢查快取：記憶體 → Neon Postgres `gfs_wind_cache` 表（`run_date, cycle, forecast_hour, fetched_at, payload jsonb`）。**`fetched_at` 未超過 3 小時直接回傳**。
3. 過期才由 [lib/gfs-wind.ts](lib/gfs-wind.ts) 重抓：依 UTC 現在時間列出候選 cycle（00/06/12/18Z），**每個 cycle 取離現在最近的 3 小時預報時距**（f000 / f003 / f006 … 最多 f012）；最新 cycle 若尚未發布（NOMADS 通常延遲 3.5～5 小時）就自動退到前一個 cycle 與對應時距，讓資料時刻盡量貼近現在。例如 UTC 05:49 會選 `00Z +6h`（資料時刻 06:00Z）。
4. 從 NOMADS `filter_gfs_0p25.pl` 只下載台灣周邊 bbox `110E-132E, 12N-34N` 的 `lev_10_m_above_ground` UGRD / VGRD，在 Node runtime 解 GRIB2 simple packing，寫回記憶體與 Postgres。
5. 重抓失敗 → 回舊資料並標 `stale: true`；連舊資料都沒有 → 讀靜態備援檔 [public/data/gfs-wind.json](public/data/gfs-wind.json)。API 整個失敗時前端也會直接讀靜態檔；連它都不行才退回 CWA 測站風速/風向 IDW。
6. 回應帶 `Cache-Control: public, s-maxage=1800, stale-while-revalidate=3600`，讓 Vercel CDN 分攤流量。`?refresh=1` 會略過快取強制重抓，需帶 `Authorization: Bearer <CRON_SECRET>`。

回應格式：`success / cached / stale / fallback` 旗標 + `run.date / cycle / forecastHour`、`fetchedAt`、`validAt`（資料代表時刻）、`grid.nx / ny / lo1 / la1 / dx / dy` 以及扁平化的 `u[]`、`v[]`。圖層角落會顯示「GFS 09/03 06Z +6h · 更新 14:20」；資料時刻超過 12 小時則顯示「⚠️ 風場資料可能過時」。

### 排程預熱

[.github/workflows/gfs-wind.yml](.github/workflows/gfs-wind.yml) 每 6 小時（各 GFS cycle 發布後約 1 小時）呼叫 `/api/wind?refresh=1`，讓第一個使用者不必等 NOMADS 下載（通常 5～20 秒）。設定方式：在 Vercel 環境變數與 GitHub repo Secrets 各設一個相同的 `CRON_SECRET`。

[.github/workflows/warm-weather.yml](.github/workflows/warm-weather.yml) 每 30 分鐘呼叫 `/api/weather/current` 與 `/api/warnings`，讓無人造訪時段也會寫入 Neon 快照，測站歷史時序才連續。兩支都是公開端點，不需 Secret；任一回非 200 即以 `::error::` 標出 HTTP code 並讓 job 失敗。

選擇 GitHub Actions 而非 `vercel.json` cron 的取捨：Vercel Hobby 方案的 cron 只能**每天一次**，設定 `0 */6 * * *` 會讓部署失敗；GitHub Actions 排程免費且不受方案限制，只多一個 Secret 要設。若升級 Pro 方案，可改在 `vercel.json` 加：

```json
{ "crons": [{ "path": "/api/wind?refresh=1", "schedule": "30 4,10,16,22 * * *" }] }
```

（Vercel cron 會自動帶 `Authorization: Bearer $CRON_SECRET`，程式碼不用改。）就算排程沒跑，`/api/wind` 也會在快取過期時自行重抓，只是該次請求會比較慢。

### 靜態備援檔

`npm run fetch:gfs-wind` 會用同一套 [lib/gfs-wind.ts](lib/gfs-wind.ts) 邏輯重新產生 `public/data/gfs-wind.json`（Node ≥ 22.18，直接執行 `.ts` 不需額外工具）。它只是最後備援，不需要定期更新。

這個版本仍然**沒有使用 Windy**。類似 Windy 的風流線效果，是由 NOAA GFS 的 u/v 格點風場 + Canvas 粒子動畫達成；測站箭頭只作為可選的觀測參考圖層。

### 地圖縮放與拖曳限制

風場展示刻意限制地圖操作範圍，這不是地圖壞掉：

- 縮放限制在 `minZoom=7` 到 `maxZoom=12`，避免縮太遠時風場粒子變成整片高速流動，也避免放太近時看到 0.25° 格點解析度的限制。
- 拖曳限制在台灣周邊海域 `19.5N-27.8N, 116E-124.8E`，保留澎湖、金門、馬祖與近海，但不讓畫面拖到 NOAA 風場格點邊緣。
- NOAA 風場資料實際抓取範圍較大：`110E-132E, 12N-34N`，因此展示邊界內仍有足夠的粒子內插緩衝。
