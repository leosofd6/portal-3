import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireUser } from "@/lib/auth/session";
import { getActiveClubInfo } from "@/lib/auth/active-club";
import { listEventsWithPendingForClub } from "@/lib/actions/payments";

import { Button } from "@/components/ui/button";
import { PaymentWizard } from "./wizard";

export const metadata: Metadata = {
  title: "New payment",
};

export default async function NewPaymentPage() {
  await requireUser();
  const { clubId } = await getActiveClubInfo();
  if (!clubId) notFound();

  const events = await listEventsWithPendingForClub();

  return (
    <div className="w-full px-6 py-8 lg:px-10">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 mb-3 text-muted-foreground"
      >
        <Link href="/dashboard/club/payments">
          <ArrowLeft className="size-4" />
          All payments
        </Link>
      </Button>

      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Club
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          New bulk payment
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          Cover one or more pending registrations with a single payment.
          You&apos;ll upload a proof file and a district officer will verify.
        </p>
      </header>

      <div className="mt-8">
        <PaymentWizard clubId={clubId} events={events} />
      </div>
    </div>
  );
}
