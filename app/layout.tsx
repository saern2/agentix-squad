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

/** A picture that fails to load (a dropped request, or a deploy in progress) is asked for again after 1, 3, 8 and 20 seconds. */
const retryImages = `(function(){var n=new WeakMap,w=[1,3,8,20];function again(i){var c=n.get(i)||0;if(c<w.length){n.set(i,c+1);setTimeout(function(){i.src=i.src},w[c]*1000)}}addEventListener('error',function(e){if(e.target instanceof HTMLImageElement)again(e.target)},true)})()`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${heading.variable} ${text.variable}`}>
      <body className="antialiased"><script dangerouslySetInnerHTML={{ __html: retryImages }} />{children}</body>
    </html>
  );
}
