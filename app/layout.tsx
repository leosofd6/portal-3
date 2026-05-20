import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: process.env.NEXT_PUBLIC_SITE_URL
    ? new URL(process.env.NEXT_PUBLIC_SITE_URL)
    : undefined,
  title: {
    default: "Leo District 306 D6",
    template: "%s · Leo District 306 D6",
  },
  description:
    "Official platform of Leo District 306 D6 — events, registrations, council and publications for clubs across Sri Lanka.",
  applicationName: "Leo District 306 D6",
  authors: [{ name: "Leo District 306 D6" }],
  icons: { icon: "/favicon.ico" },
  openGraph: {
    title: "Leo District 306 D6",
    description:
      "Official platform of Leo District 306 D6 — events, registrations, council and publications.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full bg-background text-foreground flex flex-col font-sans">
        {children}
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
