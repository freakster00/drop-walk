import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Expo } from "@/components/expo";
import { EXPO } from "@/data/expo";
import { brandById, worldSettings } from "@/lib/server/brands";

// A link to send to one sponsor: the expo in their brand, whatever is live on the main page.
export const revalidate = 300;
export const generateStaticParams = () => [];
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ brand: string }> }) {
  const brand = await brandById((await params).brand);
  if (!brand) notFound();
  return <Expo name={EXPO.event.name} brand={brand} settings={await worldSettings()} />;
}
