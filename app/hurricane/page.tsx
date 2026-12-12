/**
 * Round 14 (AC): the Hurricane & Ocean Current Simulator, a full-screen presentation. A thin server
 * component: it reads ?loc= and renders the client simulator (components/ocean).
 */
import type { Metadata } from "next";
import { HurricaneSimulator } from "@/components/ocean/HurricaneSimulator";
import { bilingual } from "@/lib/site-text";
import { localeFromSearchParam, type SearchParams } from "../site-locale";

export const metadata: Metadata = {
  title: bilingual("hurricaneTitle"),
  description: bilingual("hurricaneDescription"),
  alternates: { canonical: "/hurricane" },
};

export default async function HurricanePage({ searchParams }: { searchParams: SearchParams }) {
  return <HurricaneSimulator initialLocale={localeFromSearchParam(await searchParams)} />;
}
