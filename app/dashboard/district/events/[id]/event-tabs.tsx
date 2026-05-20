"use client";

import Link from "next/link";
import { ArrowRight, ClipboardList, CreditCard, FormInput, Info } from "lucide-react";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";

import { OverviewTab } from "./overview-tab";
import { RegistrationFormBuilder } from "./registration-form-builder";
import {
  DistrictRegistrationsTab,
  type DistrictRegistrationRow,
} from "./registrations-tab";
import type { EventRow, RegistrationFormRow } from "@/lib/actions/events";

type Props = {
  event: EventRow;
  registrationForm: RegistrationFormRow | null;
  registrations: DistrictRegistrationRow[];
};

export function EventTabs({ event, registrationForm, registrations }: Props) {
  return (
    <Tabs defaultValue="overview" className="w-full">
      <TabsList className="mb-6 w-full justify-start gap-1 overflow-x-auto bg-transparent p-0">
        <TabsTrigger value="overview" className="gap-1.5">
          <Info className="size-4" />
          Overview
        </TabsTrigger>
        <TabsTrigger value="form" className="gap-1.5">
          <FormInput className="size-4" />
          Registration form
        </TabsTrigger>
        <TabsTrigger value="registrations" className="gap-1.5">
          <ClipboardList className="size-4" />
          Registrations ({registrations.length})
        </TabsTrigger>
        <TabsTrigger value="payments" className="gap-1.5">
          <CreditCard className="size-4" />
          Payments
        </TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="m-0">
        <OverviewTab event={event} />
      </TabsContent>

      <TabsContent value="form" className="m-0">
        <RegistrationFormBuilder
          eventId={event.id}
          existing={registrationForm}
        />
      </TabsContent>

      <TabsContent value="registrations" className="m-0">
        <DistrictRegistrationsTab
          eventName={event.name}
          rows={registrations}
        />
      </TabsContent>

      <TabsContent value="payments" className="m-0">
        <div className="flex flex-col items-center gap-2 rounded-xl border bg-background px-6 py-12 text-center">
          <CreditCard className="size-7 text-muted-foreground" />
          <p className="text-sm font-medium">Payments are managed centrally</p>
          <p className="max-w-md text-sm text-muted-foreground">
            All bulk payments for this event are listed alongside every other
            event in the district payments dashboard.
          </p>
          <Button asChild className="mt-3" size="sm">
            <Link
              href={`/dashboard/district/payments?event_id=${event.id}`}
            >
              View payments for {event.name}
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </TabsContent>
    </Tabs>
  );
}
