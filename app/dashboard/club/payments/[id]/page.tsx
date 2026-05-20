import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { requireUser } from "@/lib/auth/session";
import { getPaymentById } from "@/lib/actions/payments";

import { Button } from "@/components/ui/button";
import { PaymentDetailCard } from "@/components/events/payment-detail-card";
import { LinkedRegistrationsList } from "@/components/events/linked-registrations-list";
import { ProofViewerButton } from "./proof-viewer-button";

export const metadata: Metadata = {
  title: "Payment",
};

type Params = Promise<{ id: string }>;

export default async function ClubPaymentDetailPage({
  params,
}: {
  params: Params;
}) {
  await requireUser();
  const { id } = await params;
  const detail = await getPaymentById(id);
  if (!detail) notFound();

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

      <header className="mb-6 flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Club
          </p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Payment details
          </h1>
        </div>
        {detail.proof_path ? <ProofViewerButton transactionId={detail.id} /> : null}
      </header>

      <div className="grid gap-6">
        <PaymentDetailCard detail={detail} />

        <section>
          <h3 className="mb-2 text-sm font-semibold tracking-tight">
            Linked registrations
          </h3>
          <LinkedRegistrationsList registrations={detail.registrations} />
        </section>
      </div>
    </div>
  );
}
