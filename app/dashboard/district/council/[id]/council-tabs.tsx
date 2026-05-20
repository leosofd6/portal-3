"use client";

import { Tag, Tags, Users2 } from "lucide-react";

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

import {
  CategoryManager,
} from "./category-manager";
import { PositionTypeManager } from "./position-type-manager";
import { MembersManager } from "./members-manager";
import type {
  CategoryRow,
  MemberRow,
  PositionTypeRow,
} from "@/lib/actions/council";

type Props = {
  councilId: string;
  categories: CategoryRow[];
  positionTypes: PositionTypeRow[];
  members: MemberRow[];
};

export function CouncilTabs({
  councilId,
  categories,
  positionTypes,
  members,
}: Props) {
  return (
    <Tabs defaultValue="members" className="w-full">
      <TabsList className="mb-6 w-full justify-start gap-1 overflow-x-auto bg-transparent p-0">
        <TabsTrigger value="members" className="gap-1.5">
          <Users2 className="size-4" />
          Members ({members.length})
        </TabsTrigger>
        <TabsTrigger value="categories" className="gap-1.5">
          <Tags className="size-4" />
          Categories ({categories.length})
        </TabsTrigger>
        <TabsTrigger value="positions" className="gap-1.5">
          <Tag className="size-4" />
          Position types ({positionTypes.length})
        </TabsTrigger>
      </TabsList>

      <TabsContent value="members" className="m-0">
        <MembersManager
          councilId={councilId}
          members={members}
          categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        />
      </TabsContent>

      <TabsContent value="categories" className="m-0">
        <CategoryManager councilId={councilId} categories={categories} />
      </TabsContent>

      <TabsContent value="positions" className="m-0">
        <PositionTypeManager
          councilId={councilId}
          positionTypes={positionTypes}
        />
      </TabsContent>
    </Tabs>
  );
}
