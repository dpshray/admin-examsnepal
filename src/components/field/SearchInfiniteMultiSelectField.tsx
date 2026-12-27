"use client";

import { useEffect, useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: number | string;
  label: string;
}

interface FetchPageParams {
  page: number;
  per_page: number;
  search: string;
}

interface FetchPageResult<T> {
  items: T[];
  page: number;
  totalPage: number;
}

interface Props<T> {
  label: string;
  placeholder?: string;
  searchPlaceholder?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  /** Selected ids, stored as strings */
  value: string[];
  onValueChange: (values: string[]) => void;
  queryKey: string;
  fetchPage: (params: FetchPageParams) => Promise<FetchPageResult<T>>;
  /** value must be String(id) */
  mapItem: (item: T) => SelectOption;
  perPage?: number;
  /** Edit mode: saved items with their names */
  initialSelected?: SelectOption[];
  /** How many chips to show before "+N more" */
  maxChips?: number;
}

export default function SearchInfiniteMultiSelectField<T>({
  label,
  placeholder = "Select...",
  searchPlaceholder = "Search...",
  required,
  disabled,
  error,
  value,
  onValueChange,
  queryKey,
  fetchPage,
  mapItem,
  perPage = 20,
  initialSelected,
  maxChips = 3,
}: Props<T>) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  // id -> label, so chips keep their names across pages and searches
  const [labels, setLabels] = useState<Record<string, string>>({});

  const triggerRef = useRef<HTMLButtonElement>(null);
  const [triggerWidth, setTriggerWidth] = useState<number>();
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    const el = triggerRef.current;
    if (!el) return;
    const update = () => setTriggerWidth(el.offsetWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Seed names for saved items (edit mode)
  useEffect(() => {
    if (!initialSelected?.length) return;
    setLabels((prev) => {
      const next = { ...prev };
      initialSelected.forEach((o) => {
        next[String(o.value)] = o.label;
      });
      return next;
    });
  }, [initialSelected]);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useInfiniteQuery({
      queryKey: [queryKey, "infinite-multi", debouncedSearch, perPage],
      queryFn: ({ pageParam = 1 }) =>
        fetchPage({
          page: pageParam,
          per_page: perPage,
          search: debouncedSearch,
        }),
      getNextPageParam: (last) =>
        last.page < last.totalPage ? last.page + 1 : undefined,
      initialPageParam: 1,
      enabled: open,
      staleTime: 60 * 1000,
    });

  const options: SelectOption[] =
    data?.pages.flatMap((p) => p.items.map(mapItem)) ?? [];

  // Learn names of every loaded item
  useEffect(() => {
    if (options.length === 0) return;
    setLabels((prev) => {
      let changed = false;
      const next = { ...prev };
      options.forEach((o) => {
        const k = String(o.value);
        if (next[k] !== o.label) {
          next[k] = o.label;
          changed = true;
        }
      });
      return changed ? next : prev;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const toggle = (option: SelectOption) => {
    const id = String(option.value);
    setLabels((prev) => ({ ...prev, [id]: option.label }));
    onValueChange(
      value.includes(id) ? value.filter((v) => v !== id) : [...value, id],
    );
  };

  const remove = (id: string) => onValueChange(value.filter((v) => v !== id));

  const handleScroll = () => {
    const el = listRef.current;
    if (!el || !hasNextPage || isFetchingNextPage) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 60) fetchNextPage();
  };

  const shown = value.slice(0, maxChips);
  const extra = value.length - shown.length;

  return (
    <div className="space-y-2">
      <Label className={cn(error && "text-destructive")}>
        {label} {required && <span className="text-red-500">*</span>}
      </Label>

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            ref={triggerRef}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className={cn(
              "w-full min-h-10 h-auto justify-between font-normal",
              value.length === 0 && "text-muted-foreground",
              error && "border-destructive",
            )}
          >
            <div className="flex flex-wrap items-center gap-1 flex-1 text-left">
              {value.length === 0 ? (
                <span>{placeholder}</span>
              ) : (
                <>
                  {shown.map((id) => (
                    <Badge
                      key={id}
                      variant="secondary"
                      className="rounded-sm px-2 py-0.5 text-xs font-normal h-6"
                    >
                      <span className="truncate max-w-32">
                        {labels[id] ?? `#${id}`}
                      </span>
                      <span
                        role="button"
                        aria-label="Remove"
                        className="ml-1 rounded-full hover:bg-muted-foreground/20"
                        onClick={(e) => {
                          e.stopPropagation();
                          remove(id);
                        }}
                      >
                        <X className="h-3 w-3" />
                      </span>
                    </Badge>
                  ))}
                  {extra > 0 && (
                    <span className="text-xs text-muted-foreground">
                      +{extra} more
                    </span>
                  )}
                </>
              )}
            </div>
            <div className="flex items-center gap-1 ml-2 shrink-0">
              {value.length > 0 && (
                <span
                  role="button"
                  aria-label="Clear all"
                  onClick={(e) => {
                    e.stopPropagation();
                    onValueChange([]);
                  }}
                >
                  <X className="h-4 w-4 opacity-60" />
                </span>
              )}
              <ChevronsUpDown className="h-4 w-4 opacity-50" />
            </div>
          </Button>
        </PopoverTrigger>

        <PopoverContent
          className="p-0"
          align="start"
          style={{ width: triggerWidth ? `${triggerWidth}px` : undefined }}
        >
          <Command shouldFilter={false}>
            <CommandInput
              placeholder={searchPlaceholder}
              value={search}
              onValueChange={setSearch}
            />
            <CommandList
              ref={listRef}
              onScroll={handleScroll}
              onWheel={(e) => e.stopPropagation()}
              className="max-h-64 overflow-y-auto"
            >
              {isLoading && (
                <div className="flex items-center justify-center py-4 text-sm text-gray-400">
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Loading...
                </div>
              )}
              {!isLoading && options.length === 0 && (
                <CommandEmpty>No results found.</CommandEmpty>
              )}
              <CommandGroup>
                {options.map((option) => {
                  const selected = value.includes(String(option.value));
                  return (
                    <CommandItem
                      key={option.value}
                      value={String(option.value)}
                      onSelect={() => toggle(option)}
                    >
                      <Check
                        className={cn(
                          "h-4 w-4",
                          selected ? "opacity-100" : "opacity-0",
                        )}
                      />
                      {option.label}
                    </CommandItem>
                  );
                })}
              </CommandGroup>
              {isFetchingNextPage && (
                <div className="flex items-center justify-center py-2 text-xs text-gray-400">
                  <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                  Loading more...
                </div>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
