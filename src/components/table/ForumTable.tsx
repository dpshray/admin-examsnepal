"use client";

import { useCallback, useMemo, useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Bookmark, Eye, MessageCircle, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ReusableDataTable } from "./ReusableDataTable";
import { RowActions } from "./action-button";
import ActionModal from "../modal/ActionModal";
import { ForumFormModal, ForumFormValues } from "../modal/ForumFormModal";
import { NoDataFound } from "@/lib/helper";
import { formatDate, formatTime, parseApiDate } from "@/lib/utils";
import {
  useCreateTopic,
  useDeleteForum,
  useDeleteMcqOption,
  useGetAllForums,
  useUpdateTopic,
} from "@/hooks/use-forum";
import { useRouter } from "next/navigation";
import Link from "next/link";

export interface ForumItem {
  id: number;
  question: string;
  exam_type_id: string;
  created_by_admin: boolean;
  view_count: string;
  answers_count: string;
  bookmarks_count: string;
  created_at: string;
  exam_type: { id: number; name: string } | null;
  admin: { id: number; fullname?: string } | null;
  student_profile: { id: number; name: string; email: string } | null;
  mcqs?: { id: number; option: string; is_correct: unknown }[];
}

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

export default function ForumTable() {
  const router = useRouter();
  const [currentPage, setCurrentPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [editing, setEditing] = useState<ForumItem | null>(null);
  const [deleting, setDeleting] = useState<ForumItem | null>(null);
  const [isFormOpen, setFormOpen] = useState(false);

  const { data, isLoading, isError, error, refetch } = useGetAllForums({
    page: currentPage,
    per_page: 15,
    search: searchQuery,
  } as any);

  // works whether or not the paginator is wrapped in an extra `data`
  const paginator: any = Array.isArray((data as any)?.data)
    ? data
    : (data as any)?.data;
  const forums: ForumItem[] = paginator?.data ?? [];
  const totalPages: number = paginator?.last_page ?? 1;
  const totalItems: number = paginator?.total ?? 0;

  const { mutateAsync: createTopic, isPending: creating } = useCreateTopic();
  const { mutateAsync: updateTopic, isPending: updating } = useUpdateTopic();
  const { mutate: deleteForum, isPending: deletePending } = useDeleteForum();
  const { mutateAsync: deleteOption } = useDeleteMcqOption();

  const handleSearch = useCallback((value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
  }, []);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = useCallback((item: ForumItem) => {
    setEditing(item);
    setFormOpen(true);
  }, []);

  // The hooks show the success and error toasts.
  const handleSubmit = async (values: ForumFormValues) => {
    try {
      if (editing) await updateTopic({ id: editing.id, ...values });
      else await createTopic(values);
      setFormOpen(false);
    } catch {
      // keep the modal open so the admin can retry
    }
  };

  const confirmDelete = () => {
    if (!deleting) return;
    deleteForum(deleting.id, { onSuccess: () => setDeleting(null) });
  };

  const handleDeleteOption = async (mcqId: number) => {
    await deleteOption(mcqId);
    await refetch();
  };

  const columns: ColumnDef<ForumItem>[] = useMemo(
    () => [
      {
        accessorKey: "question",
        header: "Topic",
        size: 340,
        cell: ({ row }) => {
          const { id, question, mcqs } = row.original;
          return (
            <div className="max-w-96 space-y-1.5 whitespace-normal">
              <Link
                href={`/forum/${id}`}
                title={question}
                className="line-clamp-2 wrap-break-word text-sm font-medium leading-6 text-gray-900 hover:text-blue-600 hover:underline"
              >
                {question}
              </Link>
              {!!mcqs?.length && (
                <div className="flex flex-wrap gap-1">
                  <Badge variant="secondary">MCQ</Badge>
                  {mcqs.map((m) => {
                    const correct = Number(m.is_correct) === 1;
                    return (
                      <Badge
                        key={m.id}
                        variant="outline"
                        className={
                          correct
                            ? "border-green-200 bg-green-50 text-green-700"
                            : "text-gray-600"
                        }
                      >
                        {correct && "✓ "}
                        {m.option}
                      </Badge>
                    );
                  })}
                </div>
              )}
            </div>
          );
        },
      },
      {
        id: "exam_type",
        header: "Exam type",
        size: 140,
        cell: ({ row }) => (
          <Badge
            variant="outline"
            className="border-blue-200 bg-blue-50 font-medium text-blue-700"
          >
            {row.original.exam_type?.name ?? "-"}
          </Badge>
        ),
        enableSorting: false,
      },
      {
        id: "posted_by",
        header: "Posted by",
        size: 220,
        cell: ({ row }) => {
          const { created_by_admin, admin, student_profile } = row.original;
          const name = created_by_admin
            ? (admin?.fullname ?? "Admin")
            : (student_profile?.name ?? "Student");
          return (
            <div className="flex items-center gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  created_by_admin
                    ? "bg-violet-100 text-violet-700"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {created_by_admin ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : (
                  initials(name)
                )}
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-medium text-gray-900">
                  {name}
                </span>
                <span className="text-xs text-gray-500">
                  {created_by_admin ? "Admin post" : student_profile?.email}
                </span>
              </div>
            </div>
          );
        },
        enableSorting: false,
      },
      {
        id: "activity",
        header: "Activity",
        size: 180,
        cell: ({ row }) => (
          <div className="flex items-center gap-4 text-sm tabular-nums text-gray-600">
            {[
              { label: "Views", icon: Eye, value: row.original.view_count },
              {
                label: "Answers",
                icon: MessageCircle,
                value: row.original.answers_count,
              },
              {
                label: "Bookmarks",
                icon: Bookmark,
                value: row.original.bookmarks_count,
              },
            ].map(({ label, icon: Icon, value }) => (
              <span
                key={label}
                title={label}
                className="flex items-center gap-1.5"
              >
                <Icon className="h-4 w-4 text-gray-400" aria-label={label} />
                {value}
              </span>
            ))}
          </div>
        ),
        enableSorting: false,
      },
      {
        accessorKey: "created_at",
        header: "Posted",
        size: 140,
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
      {
        id: "actions",
        header: "Actions",
        size: 110,
        cell: ({ row }) => {
          const isAdminPost = row.original.created_by_admin;
          return (
            <RowActions
              row={row}
              viewLabel="View engagement"
              onViewAction={() => router.push(`/forum/${row.original.id}`)}
              onEditAction={
                isAdminPost ? () => openEdit(row.original) : undefined
              }
              onDeleteAction={
                isAdminPost ? () => setDeleting(row.original) : undefined
              }
            />
          );
        },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [openEdit, router],
  );

  if (isError) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4">
        <h3 className="text-sm font-medium text-red-800">
          Failed to load forum questions
        </h3>
        <p className="mt-1 text-sm text-red-700">
          {(error as Error)?.message || "An unexpected error occurred"}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <ReusableDataTable<ForumItem, any>
        data={forums}
        columns={columns}
        loading={isLoading}
        onAddAction={openCreate}
        actionLabel="Add topic"
        pagination={{
          page: currentPage,
          totalPages,
          onPageChangeAction: setCurrentPage,
          dataCount: totalItems,
        }}
        onSearchAction={handleSearch}
        enableSorting
        enableSearch
        enableColumnVisibility
        searchPlaceholder="Search questions..."
        totalCount={totalItems}
        noDataText={<NoDataFound />}
      />

      <ActionModal
        open={!!deleting}
        setOpen={(open: boolean) => !open && setDeleting(null)}
        title="Delete topic"
        description={`Are you sure you want to delete "${deleting?.question ?? ""}"? This action cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={confirmDelete}
        loading={deletePending}
      />

      <ForumFormModal
        open={isFormOpen}
        topic={editing}
        onCloseAction={() => setFormOpen(false)}
        onSubmitAction={handleSubmit}
        onDeleteOptionAction={handleDeleteOption}
        isLoading={creating || updating}
      />
    </div>
  );
}
