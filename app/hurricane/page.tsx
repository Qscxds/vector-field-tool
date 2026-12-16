/**
 * Round 16 (AE), round 17 (AF): the page that serves the final slides "Ekman's equation: how wind
 * moves the ocean" (components/ocean/OceanLab). A thin server component: ?loc= picks the language and
 * ?view= the view (lib/ocean/ekman-lab labEntry: spiral, stops or an experiment; the old
 * ?mode=lecture&scene=9|7|6 links still open drag, latitude, hemisphere; nothing opens drag).
 */
import type { Metadata } from "next";
import { OceanLab } from "@/components/ocean/OceanLab";
import { labEntry } from "@/lib/ocean/ekman-lab";
import { bilingual } from "@/lib/site-text";
import { localeFromSearchParam, type SearchParams } from "../site-locale";

export const metadata: Metadata = {
  title: bilingual("hurricaneTitle"),
  description: bilingual("hurricaneDescription"),
  alternates: { canonical: "/hurricane" },
};

export default async function HurricanePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  return <OceanLab initialLocale={localeFromSearchParam(params)} initialView={labEntry(params)} />;
}
