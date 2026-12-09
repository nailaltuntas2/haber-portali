import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Haber Portalı" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0f3d7a" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr">
      <body className="min-h-screen bg-white text-slate-900 antialiased">{children}</body>
    </html>
  );
}
