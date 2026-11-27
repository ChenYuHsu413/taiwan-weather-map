import type { Metadata } from "next";
import "./globals.css";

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
    <html lang="zh-Hant">
      <body className="bg-gray-950 text-gray-100 antialiased">{children}</body>
    </html>
  );
}
