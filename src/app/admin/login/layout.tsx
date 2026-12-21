import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Administrator Sign In | Gold Doré Offer Generator",
  description:
    "Restricted advisory sign-in portal for managing Gold Processing Taskforce supply offers and incoming buyer leads.",
  alternates: {
    canonical: "/admin/login",
  },
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
  openGraph: {
    title: "Administrator Sign In | Gold Doré Offer Generator",
    description:
      "Restricted advisory console for A-B-Sy FABER Consulting and Gold Processing Taskforce.",
    url: "/admin/login",
  },
};

export default function AdminLoginLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
