import type { Metadata, Viewport } from "next";
import { Fredoka, Inter } from "next/font/google";
import type { ReactNode } from "react";
import { EXPO } from "@/data/expo";
import "./globals.css";

const fredoka = Fredoka({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-fredoka" });
// the Robo Wars broadcast UI
const inter = Inter({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-ui" });

const { name, tagline } = EXPO.event;
const description = `${tagline} Walk a 3D exhibition of student projects and partner stalls, open any profile and vote for your favourites.`;

export const metadata: Metadata = {
  title: name,
  description,
  openGraph: { title: name, description, type: "website" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${fredoka.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
