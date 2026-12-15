import type { Metadata, Viewport } from "next";
import { Inter, Montserrat, Playfair_Display } from "next/font/google";
import "./globals.css";

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

const SHARE_IMAGE_URL = "/logos/gold-offer-generator-share.jpg?v=2";

export const viewport: Viewport = {
  themeColor: "#0A1628",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(
    "https://gold-dore-offer-generator.buildandprotect.workers.dev"
  ),
  applicationName: "Gold Doré Offer Generator",
  manifest: "/manifest.webmanifest?v=2",
  appleWebApp: {
    capable: true,
    title: "Gold Offer Gen",
    statusBarStyle: "black-translucent",
  },
  title:
    "Gold Doré Offer Generator | A-B-Sy FABER Consulting & Gold Processing Taskforce",
  description:
    "Match your institutional Gold Doré purchase requirements with vetted African supply offers published via A-B-Sy FABER Consulting and the Gold Processing Taskforce. Receive an instant branded A4 offer PDF and book a private consultation.",
  keywords: [
    "Gold Doré",
    "Gold Supply Offer",
    "A-B-Sy FABER Consulting",
    "Gold Processing Taskforce",
    "FCA Cash and Carry Gold",
    "CIF Gold Doré",
    "African Gold Sourcing",
  ],
  icons: {
    icon: [
      { url: "/icon.png?v=4", type: "image/png", sizes: "192x192" },
      { url: "/favicon.ico?v=4", sizes: "any" },
    ],
    shortcut: "/favicon.ico?v=4",
    apple: [
      { url: "/apple-touch-icon.png?v=3", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title: "Gold Doré Offer Generator — A-B-Sy FABER Consulting",
    description:
      "Answer 4 structured questions and receive a verified Gold Doré supply offer PDF matched to your incoterm, market, and procedure.",
    url: "https://gold-dore-offer-generator.buildandprotect.workers.dev",
    siteName: "Gold Doré Offer Generator",
    type: "website",
    images: [
      {
        url: SHARE_IMAGE_URL,
        width: 1024,
        height: 1024,
        alt: "Gold Offer Generator — A-B-Sy FABER Consulting & Gold Processing Taskforce",
        type: "image/jpeg",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Gold Doré Offer Generator — A-B-Sy FABER Consulting",
    description:
      "Answer 4 structured questions and receive a verified Gold Doré supply offer PDF matched to your incoterm, market, and procedure.",
    images: [SHARE_IMAGE_URL],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${montserrat.variable} ${inter.variable}`}
    >
      <body className="antialiased selection:bg-[#C5A059]/30 selection:text-[#F5EDD8]">
        {children}
      </body>
    </html>
  );
}
