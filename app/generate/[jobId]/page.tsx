import type { Metadata } from "next";
import { LiveRun } from "@/components/LiveRun";

export const metadata: Metadata = { title: "Writing a guide" };

export default async function GeneratePage({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  return <LiveRun jobId={jobId} />;
}
