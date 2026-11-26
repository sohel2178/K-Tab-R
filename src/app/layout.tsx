import type { Metadata, Viewport } from "next";
import { Hind_Siliguri } from "next/font/google";
import localFont from "next/font/local";
import { I18nProvider } from "@/i18n";
import { ServiceWorker } from "@/components/ServiceWorker";
import "./globals.css";

const hind = Hind_Siliguri({
  variable: "--font-hind",
  subsets: ["latin", "bengali"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const dseg = localFont({
  variable: "--font-dseg",
  src: [
    { path: "../fonts/DSEG7Classic-Regular.woff2", weight: "400" },
    { path: "../fonts/DSEG7Classic-Bold.woff2", weight: "700" },
  ],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "SultanR", template: "%s · SultanR" },
  description: "Live position, trips, reports and alerts for your Sultan Tracker vehicle.",
  applicationName: "SultanR",
  appleWebApp: {
    capable: true,
    title: "SultanR",
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#1b252d",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${hind.variable} ${dseg.variable}`}>
      <body className="antialiased">
        <I18nProvider>{children}</I18nProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
