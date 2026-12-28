"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, MessagesSquare } from "lucide-react";
import PageHeader from "@/components/header/PageHeader";
import { Button } from "@/components/ui/button";
import EngagementTable from "@/components/table/EngagementTable";

export default function DiscussionEngagementPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <div className="p-4 sm:p-6">
      <Button asChild variant="ghost" size="sm" className="mb-3">
        <Link href="/forum">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to forum
        </Link>
      </Button>
      <PageHeader
        title="Discussion Engagement"
        icon={MessagesSquare}
        description="Answers posted on this topic."
      />
      <div className="mt-6">
        <EngagementTable topicId={Number(id)} />
      </div>
    </div>
  );
}
