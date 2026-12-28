import type { Metadata } from "next";
import { SendersView } from "@/components/SendersView";

export const metadata: Metadata = { title: "Sender emails" };

export default function SendersPage() {
  return <SendersView />;
}
