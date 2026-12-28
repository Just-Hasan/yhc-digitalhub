import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "./dark-theme.css";
import {
  ThemeProvider,
  TransferManagerProvider,
} from "@/components/shared/organisms";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

function resolveSiteUrl(): URL {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    process.env.BETTER_AUTH_URL?.trim() ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : undefined) ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined) ||
    "https://yhc-digitalhub.vercel.app";

  try {
    return new URL(raw);
  } catch {
    return new URL("https://yhc-digitalhub.vercel.app");
  }
}

const SITE_TITLE = "YHC Digitalhub — Yayasan Hasnur Centre";
const SITE_DESCRIPTION =
  "Portal digital internal Yayasan Hasnur Centre untuk sentralisasi surat menyurat & penomoran otomatis, dokumentasi media lintas unit, transparansi kerja sama, dan knowledge base.";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8fafc" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1220" },
  ],
};

export const metadata: Metadata = {
  metadataBase: resolveSiteUrl(),
  applicationName: "YHC Digitalhub",
  title: {
    default: SITE_TITLE,
    template: "%s | YHC Digitalhub",
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "YHC Digitalhub",
    "Yayasan Hasnur Centre",
    "Persuratan Otomatis",
    "Arsip Digital",
    "Dokumentasi Kegiatan",
    "Kerja Sama Unit",
    "Knowledge Base",
    "Barito Kuala",
  ],
  authors: [{ name: "Yayasan Hasnur Centre" }],
  creator: "Yayasan Hasnur Centre",
  publisher: "Yayasan Hasnur Centre",
  robots: {
    index: false,
    follow: false,
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: "/",
    siteName: "YHC Digitalhub",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "YHC Digitalhub — Portal Persuratan & Arsip Digital Yayasan Hasnur Centre",
        type: "image/jpeg",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: "/og-image.jpg",
        alt: "YHC Digitalhub — Portal Persuratan & Arsip Digital Yayasan Hasnur Centre",
      },
    ],
  },
  icons: {
    icon: [
      {
        url: "/icon/digitalhub-ikon-kotak.png",
        type: "image/png",
        sizes: "1024x1024",
      },
    ],
    shortcut: "/icon/digitalhub-ikon-kotak.png",
    apple: [
      {
        url: "/icon/digitalhub-ikon-kotak.png",
        sizes: "1024x1024",
        type: "image/png",
      },
    ],
  },
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <ThemeProvider>
          <TransferManagerProvider>
            <main>{children}</main>
          </TransferManagerProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
