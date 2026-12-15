/**
 * Round 16 (AE): the ocean-current lab (components/ocean/OceanLab), rebuilt from the course's slides
 * on complex eigenvalues and stability. A thin server component: ?loc= picks the language and
 * ?view= the experiment (lib/ocean/experiments oceanEntry; the old ?mode=lecture&scene=9|7|6 links
 * still open drag, latitude, hemisphere).
 */
import type { Metadata } from "next";
import { OceanLab } from "@/components/ocean/OceanLab";
import { oceanEntry } from "@/lib/ocean/experiments";
import { bilingual } from "@/lib/site-text";
import { localeFromSearchParam, type SearchParams } from "../site-locale";

export const metadata: Metadata = {
  title: bilingual("hurricaneTitle"),
  description: bilingual("hurricaneDescription"),
  alternates: { canonical: "/hurricane" },
};

export default async function HurricanePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  return <OceanLab initialLocale={localeFromSearchParam(params)} initialExperiment={oceanEntry(params)} />;
}
