import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Admin, Login, Setup } from "@/components/admin";
import { COOKIE, missing, validSession } from "@/lib/server/admin";
import { readBrands } from "@/lib/server/brands";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Expo admin", robots: { index: false, follow: false } };

export default async function Page() {
  const todo = missing();
  if (todo.length) return <Setup todo={todo} />;
  if (!validSession((await cookies()).get(COOKIE)?.value)) return <Login />;
  return <Admin start={await readBrands()} />;
}
