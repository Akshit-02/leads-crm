import type { Metadata } from "next";
import { Suspense } from "react";
import { CampaignView } from "@/components/CampaignView";

export const metadata: Metadata = { title: "Campaign" };

export default async function CampaignPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense>
      <CampaignView id={id} />
    </Suspense>
  );
}
