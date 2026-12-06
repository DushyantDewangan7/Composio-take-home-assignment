import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLibraryGuide } from "@/data/guides";
import { GuideView } from "@/components/GuideView";
import { loadGeneratedGuide } from "@/lib/agent/runner";
import type { Guide } from "@/lib/guide-schema";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ uc?: string; from?: string }> };

async function load(id: string): Promise<Guide | null> {
  return getLibraryGuide(id) ?? (await loadGeneratedGuide(id));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const g = await load((await params).id);
  return { title: g ? `${g.app.name} OAuth app guide` : "Guide not found" };
}

export default async function GuidePage({ params, searchParams }: Props) {
  const { id } = await params;
  const { uc, from } = await searchParams;
  const guide = await load(id);
  if (!guide) notFound();
  return <GuideView guide={guide} ucId={uc} from={from?.slice(0, 200)} />;
}
