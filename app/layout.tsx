import type { Metadata } from "next";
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

export const metadata: Metadata = {
  title: "YHC Digitalhub | Yayasan Hasnur Centre",
  description:
    "Sistem Sentralisasi Surat Menyurat, Penomoran Otomatis, dan Knowledge Base Yayasan Hasnur Centre",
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
