import { Expo } from "@/components/expo";
import { EXPO } from "@/data/expo";
import { liveBrand, worldSettings } from "@/lib/server/brands";

// Static. Rebuilt the moment a brand changes in /admin, and every 5 minutes in case that was missed.
export const revalidate = 300;

export default async function Page() {
  return <Expo name={EXPO.event.name} brand={await liveBrand()} settings={await worldSettings()} />;
}
