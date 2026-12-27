"use client";

import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ReusableDataTable } from "@/components/table/ReusableDataTable";
import SelectInputField from "@/components/field/SelectInputField";
import ActionModal from "@/components/modal/ActionModal";
import { instituteService } from "@/service/institute.service";
import { toast } from "sonner";
import { Ban, CheckCircle2, ShieldCheck, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface Institute {
    id: number;
    name: string;
    fullname: string;
    username: string;
    email: string;
    phone: string | null;
    slug: string | null;
    registered_at: string | null;
    is_approved: boolean;
    approved_at: string | null;
    is_disabled: boolean;
    disabled_at: string | null;
    status: "pending" | "active" | "disabled";
    classes_count: number;
    students_enrolled: number;
    external_exams_count: number;
    app_exams_count: number;
}

type PendingAction =
    | { type: "approve"; target: Institute }
    | { type: "toggle"; target: Institute }
    | { type: "delete"; target: Institute };

function formatDate(value: string | null) {
    if (!value) return "—";
    const date = new Date(value.replace(" ", "T"));
    if (isNaN(date.getTime())) return "—";
    return date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

const statusOptions = [
    { value: "all", label: "All Status" },
    { value: "pending", label: "Pending Approval" },
    { value: "active", label: "Active" },
    { value: "disabled", label: "Disabled" },
];

export function InstitutesTable() {
    const searchParams = useSearchParams();
    const initialStatus = searchParams.get("status");
    const validInitialStatus =
        initialStatus && ["pending", "active", "disabled"].includes(initialStatus)
            ? initialStatus
            : "all";

    const [currentPage, setCurrentPage] = useState(1);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState(validInitialStatus);
    const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
    const [actionLoading, setActionLoading] = useState(false);

    const queryClient = useQueryClient();

    const { data, isLoading } = useQuery({
        queryKey: ["admin-institutes", currentPage, searchQuery, statusFilter],
        queryFn: async () => {
            const res = await instituteService.getAllInstitutes({
                page: currentPage,
                search: searchQuery,
                status: statusFilter === "all" ? undefined : statusFilter,
            });
            return {
                data: res?.data?.data ?? [],
                current_page: res?.data?.current_page ?? 1,
                last_page: res?.data?.last_page ?? 1,
                total: res?.data?.total ?? 0,
            };
        },
    });

    const invalidateAll = useCallback(() => {
        queryClient.invalidateQueries({ queryKey: ["admin-institutes"] });
        queryClient.invalidateQueries({ queryKey: ["admin-dashboard-summary"] });
    }, [queryClient]);

    const handleSearchChange = useCallback((query: string) => {
        setSearchQuery(query);
        setCurrentPage(1);
    }, []);

    const handleStatusChange = useCallback((value: string | number) => {
        setStatusFilter(String(value));
        setCurrentPage(1);
    }, []);

    const handleConfirmAction = async () => {
        if (!pendingAction) return;
        setActionLoading(true);
        try {
            if (pendingAction.type === "approve") {
                await instituteService.approveInstitute(pendingAction.target.id);
                toast.success("Account approved and activated.");
            } else if (pendingAction.type === "toggle") {
                await instituteService.toggleStatus(pendingAction.target.id);
                toast.success(pendingAction.target.is_disabled ? "Account enabled." : "Account disabled.");
            } else if (pendingAction.type === "delete") {
                await instituteService.deleteInstitute(pendingAction.target.id);
                toast.success("Account permanently deleted.");
            }
            setPendingAction(null);
            invalidateAll();
        } catch (err: any) {
            toast.error(err?.response?.data?.message || "Failed to update account.");
        } finally {
            setActionLoading(false);
        }
    };

    const handleBulkDelete = useCallback(
        async (selected: Institute[]) => {
            if (selected.length === 0) return;
            try {
                await instituteService.bulkDeleteInstitutes(selected.map((s) => s.id));
                toast.success(`${selected.length} account(s) deleted.`);
                invalidateAll();
            } catch (err: any) {
                toast.error(err?.response?.data?.message || "Failed to delete selected accounts.");
            }
        },
        [invalidateAll]
    );

    const columns: ColumnDef<Institute>[] = useMemo(
        () => [
            {
                id: "select",
                header: ({ table }) => (
                    <Checkbox
                        checked={
                            table.getIsAllPageRowsSelected() ||
                            (table.getIsSomePageRowsSelected() && "indeterminate")
                        }
                        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
                        aria-label="Select all accounts"
                    />
                ),
                cell: ({ row }) => (
                    <Checkbox
                        checked={row.getIsSelected()}
                        onCheckedChange={(value) => row.toggleSelected(!!value)}
                        aria-label={`Select ${row.original.name}`}
                    />
                ),
                size: 44,
                enableSorting: false,
                enableHiding: false,
            },
            {
                accessorKey: "name",
                header: "Name",
                size: 240,
                cell: ({ row }) => (
                    <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{row.original.name || "Unknown"}</p>
                        <p className="text-xs text-muted-foreground truncate">{row.original.email}</p>
                        {row.original.phone && (
                            <p className="text-xs text-muted-foreground truncate">{row.original.phone}</p>
                        )}
                    </div>
                ),
            },
            {
                accessorKey: "registered_at",
                header: "Registered",
                size: 120,
                cell: ({ row }) => <span className="text-sm">{formatDate(row.original.registered_at)}</span>,
            },
            {
                accessorKey: "classes_count",
                header: "Classes",
                size: 80,
                cell: ({ row }) => <span className="text-sm">{row.original.classes_count}</span>,
            },
            {
                accessorKey: "students_enrolled",
                header: "Students Enrolled",
                size: 120,
                cell: ({ row }) => <span className="text-sm">{row.original.students_enrolled}</span>,
            },
            {
                accessorKey: "external_exams_count",
                header: "External Exams",
                size: 110,
                cell: ({ row }) => <span className="text-sm">{row.original.external_exams_count}</span>,
            },
            {
                accessorKey: "app_exams_count",
                header: "Examsnepal App Exams",
                size: 140,
                cell: ({ row }) => <span className="text-sm">{row.original.app_exams_count}</span>,
            },
            {
                accessorKey: "status",
                header: "Status",
                size: 110,
                cell: ({ row }) => {
                    const status = row.original.status ?? (!row.original.is_approved ? "pending" : row.original.is_disabled ? "disabled" : "active");
                    return (
                        <Badge
                            className={cn(
                                "border-0",
                                status === "pending" && "bg-amber-500 text-white",
                                status === "active" && "bg-green-600 text-white",
                                status === "disabled" && "bg-red-600 text-white"
                            )}
                        >
                            {status === "pending" ? "Pending" : status === "disabled" ? "Disabled" : "Active"}
                        </Badge>
                    );
                },
            },
            {
                id: "actions",
                header: "Actions",
                size: 190,
                cell: ({ row }) => {
                    const item = row.original;
                    const isPending = !item.is_approved;
                    return (
                        <div className="flex items-center gap-1.5">
                            {isPending ? (
                                <Button
                                    size="sm"
                                    className="bg-green-600 hover:bg-green-700 text-white"
                                    onClick={() => setPendingAction({ type: "approve", target: item })}
                                >
                                    <ShieldCheck className="h-4 w-4 mr-1" />
                                    Approve
                                </Button>
                            ) : item.is_disabled ? (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPendingAction({ type: "toggle", target: item })}
                                >
                                    <CheckCircle2 className="h-4 w-4 mr-1" />
                                    Enable
                                </Button>
                            ) : (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setPendingAction({ type: "toggle", target: item })}
                                >
                                    <Ban className="h-4 w-4 mr-1" />
                                    Disable
                                </Button>
                            )}
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-red-600 hover:bg-red-50 hover:text-red-700"
                                title="Delete account"
                                onClick={() => setPendingAction({ type: "delete", target: item })}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    );
                },
            },
        ],
        []
    );

    const institutes = data?.data ?? [];
    const totalPages = data?.last_page ?? 1;
    const totalCount = data?.total ?? 0;

    const modalCopy = (() => {
        if (!pendingAction) return null;
        const name = pendingAction.target.name || pendingAction.target.email;
        if (pendingAction.type === "approve") {
            return {
                title: "Approve Account",
                description: `Approve ${name}? They will be able to log in and appear on the public classes page.`,
                confirmLabel: "Approve",
                confirmVariant: "default" as const,
            };
        }
        if (pendingAction.type === "delete") {
            return {
                title: "Delete Account",
                description: `Permanently delete ${name} (${pendingAction.target.email})? This removes the account and any associated classes or exams and cannot be undone.`,
                confirmLabel: "Delete",
                confirmVariant: "destructive" as const,
            };
        }
        return pendingAction.target.is_disabled
            ? {
                  title: "Enable Account",
                  description: `Enable ${name}? They will be able to log in again and their classes will be listed on the website.`,
                  confirmLabel: "Enable",
                  confirmVariant: "default" as const,
              }
            : {
                  title: "Disable Account",
                  description: `Disable ${name}? They will be logged out, unable to log in, and hidden from the classes page on the website.`,
                  confirmLabel: "Disable",
                  confirmVariant: "destructive" as const,
              };
    })();

    return (
        <>
            <div className="mb-4 max-w-xs">
                <SelectInputField
                    placeholder="Filter by status"
                    options={statusOptions}
                    onChangeAction={handleStatusChange}
                    value={statusFilter}
                />
            </div>

            <ReusableDataTable
                data={institutes}
                columns={columns}
                loading={isLoading}
                enableSearch
                enableSorting
                enableRowSelection
                onDeleteAction={handleBulkDelete}
                searchPlaceholder="Search by name, email or organization..."
                onSearchAction={handleSearchChange}
                pagination={{
                    page: currentPage,
                    totalPages,
                    pageSize: institutes.length,
                    onPageChangeAction: setCurrentPage,
                    dataCount: totalCount,
                }}
            />

            <ActionModal
                open={!!pendingAction}
                setOpen={(open) => !open && setPendingAction(null)}
                title={modalCopy?.title ?? ""}
                description={modalCopy?.description ?? ""}
                confirmLabel={modalCopy?.confirmLabel ?? "Confirm"}
                confirmVariant={modalCopy?.confirmVariant ?? "default"}
                loading={actionLoading}
                onConfirm={handleConfirmAction}
            />
        </>
    );
}
