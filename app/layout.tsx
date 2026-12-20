import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { TransferManagerProvider } from "@/components/shared/organisms";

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
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <TransferManagerProvider>
          <main>{children}</main>
          <Toaster />
        </TransferManagerProvider>
      </body>
    </html>
  );
}
