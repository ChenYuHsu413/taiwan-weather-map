import { ImageResponse } from "next/og";

// Edge runtime：Next 14 的 next/og 在 Node runtime 於 Windows 解析內建字型路徑會失敗（Invalid URL）。
export const runtime = "edge";
export const alt = "台灣即時氣象地圖";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TITLE = "台灣即時氣象地圖";
const SUBTITLE = "中央氣象署開放資料 · 氣溫 雨量 雷達 颱風 風場";

/** next/og 內建字型不含中文，向 Google Fonts 取只含所需字元的 Noto Sans TC 子集。 */
async function loadFont(text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch(
        `https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@700&text=${encodeURIComponent(text)}`
      )
    ).text();
    const url = css.match(/src: url\((.+?)\) format/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

export default async function OpengraphImage() {
  const font = await loadFont(TITLE + SUBTITLE);
  // 取不到中文字型時改用英文，避免輸出豆腐字。
  const title = font ? TITLE : "Taiwan Weather Map";
  const subtitle = font ? SUBTITLE : "Real-time CWA open data visualization";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "linear-gradient(135deg, #0f172a 0%, #0c4a6e 100%)",
          color: "#f8fafc",
          fontFamily: font ? "Noto Sans TC" : undefined,
        }}
      >
        <div style={{ display: "flex", gap: 16, marginBottom: 40 }}>
          {["#38bdf8", "#4ade80", "#facc15", "#fb923c", "#ef4444"].map((c) => (
            <div key={c} style={{ width: 72, height: 12, borderRadius: 6, background: c }} />
          ))}
        </div>
        <div style={{ fontSize: 88, fontWeight: 700 }}>{title}</div>
        <div style={{ marginTop: 24, fontSize: 36, color: "#cbd5e1" }}>{subtitle}</div>
      </div>
    ),
    {
      ...size,
      fonts: font ? [{ name: "Noto Sans TC", data: font, weight: 700, style: "normal" }] : undefined,
    }
  );
}
