import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Agentix Squad | AI Learning & Scholarships",
  description: "Learn AI through practical projects and a community you can ask for help. Explore Agentix Squad’s annual plan and scholarship opportunities.",
  other: {
    "codex-preview": "development",
  },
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
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
