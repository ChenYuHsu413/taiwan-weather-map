import type { Metadata } from "next";
import { JetBrains_Mono, Noto_Sans_TC } from "next/font/google";
import "./globals.css";

// 中文字型；CJK 字型檔依 unicode-range 分片，不預載，由瀏覽器按需下載。
const sans = Noto_Sans_TC({
  weight: ["400", "500", "700"],
  variable: "--font-sans",
  display: "swap",
  preload: false,
});

// 數字一律等寬。
const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const SITE_URL = "https://taiwan-weather-map.vercel.app";
const TITLE = "台灣即時氣象地圖";
const DESCRIPTION = "中央氣象署開放資料即時視覺化地圖（類 Windy 風格）";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: TITLE,
    title: TITLE,
    description: DESCRIPTION,
    locale: "zh_TW",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-Hant" className={`${sans.variable} ${mono.variable}`}>
      <body className="bg-gray-950 font-sans text-gray-100 antialiased">{children}</body>
    </html>
  );
}
