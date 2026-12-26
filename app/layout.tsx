import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Agentix Squad | Learn AI with people beside you",
  description: "Learn AI through practical projects and a community you can ask for help. Join the annual plan or apply for a scholarship in two minutes.",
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
