"use client";

import PageHeader from "@/components/header/PageHeader";
import ForumTable from "@/components/table/ForumTable";
import { MessagesSquare } from "lucide-react";

export default function ForumPage() {
  return (
    <div className="p-4 sm:p-6">
      <PageHeader
        title="Forum"
        icon={MessagesSquare}
        description="Post discussion topics and manage forum questions."
      />
      <div className="mt-6">
        <ForumTable />
      </div>
    </div>
  );
}
