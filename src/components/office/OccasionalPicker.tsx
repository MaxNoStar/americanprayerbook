import { useId, useMemo, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import type { OccasionalPickerOption } from "@/lib/office/blocks";
import { cn } from "@/lib/utils";

type OccasionalPickerProps = {
  slot: "prayers" | "thanksgivings";
  title: string;
  selected: readonly string[];
  options: readonly OccasionalPickerOption[];
  onToggle?: (id: string) => void;
  onClear?: (ids: readonly string[]) => void;
};

/**
 * Quiet collapsible checklist for adding occasional prayers or thanksgivings
 * into the current office. Hidden in print; checked prayers appear directly
 * below it as ordinary liturgical blocks.
 */
export function OccasionalPicker({
  slot,
  title,
  selected,
  options,
  onToggle,
  onClear,
}: OccasionalPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const panelId = useId();

  const showFilter = options.length > 12;
  const trimmedQuery = showFilter ? query.trim() : "";
  const normalizedQuery = trimmedQuery.toLowerCase();

  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const filteredOptions = useMemo(() => {
    if (!normalizedQuery) return options;
    return options.filter(
      (option) =>
        option.label.toLowerCase().includes(normalizedQuery) ||
        (option.hint?.toLowerCase().includes(normalizedQuery) ?? false),
    );
  }, [options, normalizedQuery]);

  if (options.length === 0) return null;

  const selectedCount = selected.length;
  const showClear = selectedCount > 0 && Boolean(onClear);
  const noun = slot === "thanksgivings" ? "thanksgivings" : "prayers";
  const emptyCue =
    slot === "thanksgivings"
      ? "Choose thanksgivings for this office"
      : "Choose prayers for this office";

  return (
    <div
      data-testid={`occasional-picker-${slot}`}
      className="my-6 rounded-[var(--radius-md)] border border-rule/45 bg-paper-deep/35 font-ui print:hidden"
    >
      <div className="flex items-center gap-1">
        <button
          type="button"
          data-testid={`occasional-picker-toggle-${slot}`}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((was) => !was)}
          className={cn(
            "flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-[var(--radius-md)] px-3.5 py-2.5 text-left transition-colors duration-150 hover:bg-paper-deep/55",
            open && "rounded-b-none",
            showClear && "rounded-r-none",
          )}
        >
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-display text-base font-medium leading-snug text-ink">
                {title}
              </span>
              {selectedCount > 0 ? (
                <span className="rounded-full border border-rubric/30 bg-rubric/10 px-2 py-0.5 font-ui text-xs font-medium leading-none text-rubric">
                  {selectedCount} added
                </span>
              ) : null}
            </span>
            {selectedCount === 0 ? (
              <span className="mt-0.5 block font-ui text-xs leading-snug text-muted">
                {emptyCue}
              </span>
            ) : null}
          </span>
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted transition-transform duration-150",
              open && "rotate-180",
            )}
            aria-hidden="true"
          />
        </button>

        {showClear && onClear ? (
          <button
            type="button"
            onClick={() => onClear(selected)}
            aria-label={`Clear ${title.toLowerCase()}`}
            className="mr-1.5 inline-flex min-h-11 shrink-0 items-center rounded-[var(--radius-sm)] px-2.5 font-ui text-xs font-medium text-muted transition-colors duration-150 hover:bg-paper-deep/55 hover:text-ink"
          >
            Clear
          </button>
        ) : null}
      </div>

      {open ? (
        <div id={panelId} className="border-t border-rule/40">
          {showFilter ? (
            <div className="border-b border-rule/35 px-3 py-2.5">
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-muted"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Filter ${noun}…`}
                  aria-label={`Filter ${title.toLowerCase()}`}
                  className="min-h-11 w-full rounded-[var(--radius-sm)] border border-rule/45 bg-paper/80 py-2 pl-9 pr-11 font-ui text-sm text-ink placeholder:text-muted shadow-[var(--shadow-border)] transition-colors duration-150 hover:border-rule/75 focus:border-rule [&::-webkit-search-cancel-button]:appearance-none"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear filter"
                    className="absolute right-0 top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-[var(--radius-sm)] text-muted transition-colors duration-150 hover:text-ink"
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="folio-scroll max-h-80 overflow-y-auto p-2 sm:max-h-96">
            {filteredOptions.length === 0 ? (
              <p className="px-3 py-6 text-center font-ui text-sm leading-snug text-muted">
                No {noun} match “{trimmedQuery}”.
              </p>
            ) : (
              <div
                className={cn(
                  "grid grid-cols-1 gap-0.5",
                  showFilter && "sm:grid-cols-2 sm:gap-x-2",
                )}
              >
                {filteredOptions.map((option) => {
                  const isIncluded = Boolean(option.includedToday);
                  const isChecked = isIncluded || selectedSet.has(option.id);
                  return (
                    <label
                      key={option.id}
                      className={cn(
                        "flex min-h-11 min-w-0 items-start gap-3 rounded-[var(--radius-sm)] px-2.5 py-2 transition-colors duration-150",
                        isIncluded
                          ? "cursor-default opacity-75"
                          : isChecked
                            ? "cursor-pointer bg-paper/65 shadow-[var(--shadow-border)] hover:bg-paper/85"
                            : "cursor-pointer hover:bg-paper-deep/55",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        disabled={isIncluded}
                        onChange={() => {
                          if (!isIncluded) onToggle?.(option.id);
                        }}
                        className="mt-1 size-4 shrink-0 accent-rubric"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block break-words font-display text-[0.98rem] leading-snug text-ink">
                          {option.label}
                        </span>
                        {option.hint ? (
                          <span className="mt-0.5 block break-words font-ui text-xs leading-snug text-muted">
                            {option.hint}
                          </span>
                        ) : null}
                        {isIncluded ? (
                          <span className="mt-0.5 inline-block font-ui text-xs leading-snug text-muted">
                            Included today
                          </span>
                        ) : null}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
