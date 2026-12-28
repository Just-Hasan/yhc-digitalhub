import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "YHC Digitalhub — Yayasan Hasnur Centre",
    short_name: "DigitalHub",
    description:
      "Portal digital internal Yayasan Hasnur Centre untuk sentralisasi surat menyurat & penomoran otomatis, dokumentasi media lintas unit, kerja sama, dan knowledge base.",
    start_url: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#11284b",
    lang: "id",
    icons: [
      {
        src: "/icon/digitalhub-ikon-kotak.png",
        sizes: "1024x1024",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon/digitalhub-ikon-kotak.png",
        sizes: "1024x1024",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
