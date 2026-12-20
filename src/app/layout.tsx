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

const SITE_URL = "https://gold-dore-offer-generator.buildandprotect.workers.dev";
const FABER_CONSULTING_URL = "https://faberconsulting.buildandprotect.workers.dev/";
const SHARE_IMAGE_URL = "/logos/gold-offer-generator-og.jpg?v=4";

const SEO_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${FABER_CONSULTING_URL}#organization`,
      name: "A-B-Sy FABER Consulting",
      alternateName: [
        "ABSy FABER Consulting",
        "A-B-Sy FABER",
        "FABER Consulting",
      ],
      url: FABER_CONSULTING_URL,
      logo: `${SITE_URL}/logos/faber.png`,
      email: "gold@absyfaberconsulting.de",
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "Gold Doré Offer Generator",
      url: SITE_URL,
      publisher: {
        "@id": `${FABER_CONSULTING_URL}#organization`,
      },
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#webapp`,
      name: "Gold Doré Offer Generator",
      url: SITE_URL,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description:
        "Institutional Gold Doré supply offer matching platform by A-B-Sy FABER Consulting in cooperation with the Gold Processing Taskforce. Match purchase requirements with vetted African Gold Doré offers and receive an instant branded A4 offer PDF.",
      keywords:
        "Gold Doré, Gold Doré Offer Generator, Gold Supply Offer, A-B-Sy FABER Consulting, ABSy FABER Consulting, Gold Processing Taskforce, FCA Cash and Carry Gold, CIF Gold Doré, African Gold Sourcing",
      publisher: {
        "@id": `${FABER_CONSULTING_URL}#organization`,
      },
      provider: {
        "@id": `${FABER_CONSULTING_URL}#organization`,
      },
      creator: {
        "@id": `${FABER_CONSULTING_URL}#organization`,
      },
    },
  ],
};

export const viewport: Viewport = {
  themeColor: "#0A1628",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "Gold Doré Offer Generator",
  manifest: "/manifest.webmanifest?v=3",
  appleWebApp: {
    capable: true,
    title: "Gold Offer Gen",
    statusBarStyle: "black-translucent",
  },
  title: "Gold Doré Offer Generator | Verified Gold Supply Matching",
  description:
    "Match your institutional Gold Doré purchase requirements with vetted African supply offers published via the Gold Processing Taskforce. Receive an instant branded A4 offer PDF and book a private consultation.",
  keywords: [
    "Gold Doré",
    "Gold Doré Offer Generator",
    "Gold Supply Offer",
    "A-B-Sy FABER Consulting",
    "ABSy FABER Consulting",
    "Gold Processing Taskforce",
    "FCA Cash and Carry Gold",
    "CIF Gold Doré",
    "African Gold Sourcing",
  ],
  authors: [
    {
      name: "A-B-Sy FABER Consulting",
      url: FABER_CONSULTING_URL,
    },
  ],
  creator: "A-B-Sy FABER Consulting",
  publisher: "A-B-Sy FABER Consulting",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [
      { url: "/icon.png?v=5", type: "image/png", sizes: "192x192" },
      { url: "/favicon.ico?v=5", sizes: "any" },
    ],
    shortcut: "/favicon.ico?v=5",
    apple: [
      { url: "/apple-touch-icon.png?v=4", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    title: "Gold Doré Offer Generator",
    description:
      "Answer 4 structured questions and receive a verified Gold Doré supply offer PDF matched to your incoterm, market, and procedure.",
    url: SITE_URL,
    siteName: "Gold Doré Offer Generator",
    type: "website",
    images: [
      {
        url: SHARE_IMAGE_URL,
        width: 1200,
        height: 630,
        alt: "Gold Doré Offer Generator — Verified Gold Doré Supply Matching",
        type: "image/jpeg",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Gold Doré Offer Generator",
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
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(SEO_JSON_LD) }}
        />
        {children}
      </body>
    </html>
  );
}
