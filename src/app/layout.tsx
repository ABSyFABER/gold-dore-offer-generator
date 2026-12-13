import type { Metadata } from "next";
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

export const metadata: Metadata = {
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
  openGraph: {
    title: "Gold Doré Offer Generator — A-B-Sy FABER Consulting",
    description:
      "Answer 4 structured questions and receive a verified Gold Doré supply offer PDF matched to your destination, origin, incoterm, and procedure.",
    type: "website",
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
