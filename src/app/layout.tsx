import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  themeColor: "#020617",
};

export const metadata: Metadata = {
  title: "IP Inspector | Professional IP Intelligence & Risk Analysis",
  description: "Advanced IP intelligence platform. Deep scan for proxy, VPN, residential status, and security risk scores with premium visualization.",
  keywords: ["IP Inspector", "IP Analysis", "Proxy Detection", "VPN Check", "IP Quality Score", "Scamalytics"],
  authors: [{ name: "IP Inspector Team" }],
  openGraph: {
    title: "IP Inspector | Premium IP Intel",
    description: "揭示 IP 背后隐藏的身份特征、风险系数与地理轨迹。",
    url: "https://ip-inspector.cc",
    siteName: "IP Inspector",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
      },
    ],
    locale: "zh_CN",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "IP Inspector",
    description: "Next-Gen IP Intelligence System",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
