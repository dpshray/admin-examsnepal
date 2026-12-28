"use client";

import { useEffect, useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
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

interface SearchInfiniteSelectFieldProps<T> {
  label: string;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  value?: number | string;
  onChangeAction: (value: number | string, option?: SelectOption) => void;
  /** Unique cache key for this field's data, e.g. "products", "vendors" */
  queryKey: string;
  /** Fetches one page of raw items for a given page/per_page/search */
  fetchPage: (params: FetchPageParams) => Promise<FetchPageResult<T>>;
  /** Converts a raw item into { value, label } for display */
  mapItem: (item: T) => SelectOption;
  perPage?: number;
  /** Edit mode: pass the currently-selected item's option so the label
   * shows correctly before the dropdown has been opened/searched. */
  initialSelected?: SelectOption | null;
}

export default function SearchInfiniteSelectField<T>({
  label,
  placeholder = "Select...",
  searchPlaceholder = "Search...",
  emptyText = "No results found.",
  required,
  disabled,
  error,
  value,
  onChangeAction,
  queryKey,
  fetchPage,
  mapItem,
  perPage = 20,
  initialSelected,
}: SearchInfiniteSelectFieldProps<T>) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedLabel, setSelectedLabel] = useState<string | undefined>(
    initialSelected?.label,
  );

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [triggerWidth, setTriggerWidth] = useState<number>();

  // Debounce search input so we don't fire a request on every keystroke
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedSearch(search), 350);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [search]);

  useEffect(() => {
    if (!triggerRef.current) return;
    const el = triggerRef.current;
    const update = () => setTriggerWidth(el.offsetWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const initialLabel = initialSelected?.label;
  const [prevInitialLabel, setPrevInitialLabel] = useState(initialLabel);

  if (initialLabel !== prevInitialLabel) {
    setPrevInitialLabel(initialLabel);
    if (initialLabel) setSelectedLabel(initialLabel);
  }

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading } =
    useInfiniteQuery({
      queryKey: [queryKey, "infinite-select", debouncedSearch, perPage],
      queryFn: ({ pageParam = 1 }) =>
        fetchPage({
          page: pageParam,
          per_page: perPage,
          search: debouncedSearch,
        }),
      getNextPageParam: (lastPage) =>
        lastPage.page < lastPage.totalPage ? lastPage.page + 1 : undefined,
      initialPageParam: 1,
      enabled: open, // don't fetch until the user actually opens the dropdown
    });

  const options: SelectOption[] =
    data?.pages.flatMap((page) => page.items.map(mapItem)) ?? [];

  const listRef = useRef<HTMLDivElement>(null);

  const handleScroll = () => {
    const el = listRef.current;
    if (!el || !hasNextPage || isFetchingNextPage) return;
    const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
    if (nearBottom) fetchNextPage();
  };

  const handleSelect = (option: SelectOption) => {
    setSelectedLabel(option.label);
    onChangeAction(option.value, option);
    setOpen(false);
  };

  return (
    <div className="space-y-2">
      <Label>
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
              "w-full justify-between font-normal",
              !value && "text-muted-foreground",
            )}
          >
            {selectedLabel ?? placeholder}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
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
            {/* single scroll container now — no wrapper div */}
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
                <CommandEmpty>{emptyText}</CommandEmpty>
              )}

              <CommandGroup>
                {options.map((option) => (
                  <CommandItem
                    key={option.value}
                    value={String(option.value)}
                    onSelect={() => handleSelect(option)}
                  >
                    <Check
                      className={cn(
                        "h-4 w-4",
                        value === option.value ? "opacity-100" : "opacity-0",
                      )}
                    />
                    {option.label}
                  </CommandItem>
                ))}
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
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
