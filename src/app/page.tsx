import { Expo } from "@/components/expo";
import { EXPO } from "@/data/expo";
import { getSponsor } from "@/data/sponsors";

export default function Page() {
  const { name, sponsor } = EXPO.event;
  const pack = getSponsor(sponsor);
  return <Expo name={name} branded={!!pack} note={pack?.note} />;
}
