import { Suspense } from "react";
import type { Metadata } from "next";
import SupportCenter from "@/components/support/SupportCenter";
import { getSupportConfig } from "@/lib/support";

export const metadata: Metadata = {
  title: "Centre d’aide · Talen",
  description: "Questions fréquentes, chat avec l’équipe Talen et contact WhatsApp.",
};

// Réglages (questions, WhatsApp, email) gérés dans l'admin › Support
export const revalidate = 300;

export default async function HelpPage() {
  const config = await getSupportConfig();
  return (
    <Suspense>
      <SupportCenter config={config} />
    </Suspense>
  );
}
