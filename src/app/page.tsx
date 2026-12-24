import { Expo } from "@/components/expo";
import { EXPO } from "@/data/expo";
import { getSponsor } from "@/data/sponsors";

export default function Page() {
  const { name, tagline, sponsor } = EXPO.event;
  const pack = getSponsor(sponsor);
  return (
    <Expo
      name={name}
      tagline={tagline}
      sponsor={pack && { name: pack.name, logo: pack.images.logo, note: pack.note }}
    />
  );
}
