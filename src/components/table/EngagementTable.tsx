"use client";

import { useCallback, useMemo, useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { ReusableDataTable } from "./ReusableDataTable";
import { NoDataFound } from "@/lib/helper";
import { formatDate, formatTime, parseApiDate } from "@/lib/utils";
import { useGetDiscussionEngagement } from "@/hooks/use-forum";

interface AnswerItem {
  id: number;
  user_id: number;
  answer: string;
  created_at: string;
  is_deleted: string;
  student_profile?: { name: string; email: string } | null;
}

export default function EngagementTable({ topicId }: { topicId: number }) {
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");

  const { data, isLoading, isError, error } = useGetDiscussionEngagement(
    topicId,
    { page: currentPage, per_page: 10, search: searchQuery } as any,
  );

  const result = data?.data;
  const answers: AnswerItem[] = result?.data ?? [];
  const totalPages: number = result?.last_page ?? 1;
  const totalItems: number = result?.total ?? 0;

  const handleSearch = useCallback((value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  }, []);

  const columns: ColumnDef<AnswerItem>[] = useMemo(
    () => [
      {
        accessorKey: "answer",
        header: "Answer",
        size: 420,
        cell: ({ row }) => (
          <div className="max-w-xl space-y-1">
            <p className="whitespace-pre-wrap wrap-break-word text-sm leading-6 text-gray-900">
              {row.original.answer}
            </p>
            {row.original.is_deleted === "1" && (
              <Badge variant="destructive">Deleted</Badge>
            )}
          </div>
        ),
      },
      {
        id: "student",
        header: "Student",
        size: 220,
        cell: ({ row }) => {
          const { student_profile, user_id } = row.original;
          return (
            <div className="flex flex-col">
              <span className="text-sm font-medium text-gray-900">
                {student_profile?.name ?? `User #${user_id}`}
              </span>
              <span className="text-xs text-gray-500">
                {student_profile?.email}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "created_at",
        header: "Answered",
        size: 150,
        cell: ({ row }) => {
          const date = parseApiDate(row.original.created_at);
          if (!date) return <span>-</span>;
          return (
            <div className="flex flex-col">
              <span className="text-sm text-gray-900">{formatDate(date)}</span>
              <span className="text-xs text-gray-500">{formatTime(date)}</span>
            </div>
          );
        },
      },
    ],
    [],
  );

  if (isError) {
    return (
      <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {(error as Error)?.message || "Failed to load answers"}
      </p>
    );
  }

  return (
    <ReusableDataTable<AnswerItem, any>
      data={answers}
      columns={columns}
      loading={isLoading}
      pagination={{
        page: currentPage,
        totalPages,
        onPageChangeAction: setCurrentPage,
        dataCount: totalItems,
      }}
      onSearchAction={handleSearch}
      enableSearch
      searchPlaceholder="Search answers..."
      totalCount={totalItems}
      noDataText={<NoDataFound />}
    />
  );
}
