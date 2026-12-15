/**
 * Round 14 (AC): the Hurricane & Ocean Current Simulator, a full-screen presentation. A thin server
 * component: it reads ?loc= and renders the client simulator (components/ocean). Round 15 (AD):
 * ?mode=lecture&scene=9|7|6 opens the lecture mode (lib/ocean/lecture hurricaneEntry; scene defaults to 9).
 */
import type { Metadata } from "next";
import { HurricaneSimulator } from "@/components/ocean/HurricaneSimulator";
import { hurricaneEntry } from "@/lib/ocean/lecture";
import { bilingual } from "@/lib/site-text";
import { localeFromSearchParam, type SearchParams } from "../site-locale";

export const metadata: Metadata = {
  title: bilingual("hurricaneTitle"),
  description: bilingual("hurricaneDescription"),
  alternates: { canonical: "/hurricane" },
};

export default async function HurricanePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  return <HurricaneSimulator initialLocale={localeFromSearchParam(params)} entry={hurricaneEntry(params)} />;
}
