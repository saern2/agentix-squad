import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { siteUrl } from "@/lib/site";

const heading = localFont({ src: "./fonts/newsreader.woff2", variable: "--serif", weight: "400", display: "swap" });
const text = localFont({ src: "./fonts/figtree.woff2", variable: "--sans", weight: "300 900", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Agentix Squad",
  icons: {
    icon: { url: "/images/agentix-network-icon.png", type: "image/png", sizes: "64x64" },
    shortcut: "/images/agentix-network-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${heading.variable} ${text.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
