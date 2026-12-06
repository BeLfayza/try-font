import type { Metadata, Viewport } from "next";
import { DM_Mono, Inter } from "next/font/google";
import Script from "next/script";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const dmMono = DM_Mono({
  variable: "--font-dm-mono",
  weight: ["400", "500"],
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "TryFont — Local font tester",
  description:
    "Preview and compare TTF/OTF font files directly in your browser. Every file stays on your device.",
};

export const viewport: Viewport = {
  themeColor: "#0b0b0b",
  colorScheme: "dark light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${inter.variable} ${dmMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-canvas font-sans text-ink">
        <Script id="tryfont-theme" strategy="beforeInteractive">
          {`try{var t=localStorage.getItem("tryfont-theme");if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t}}catch(e){}`}
        </Script>
        {children}
      </body>
    </html>
  );
}
