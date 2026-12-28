import { useId, useState } from "react";
import { X } from "lucide-react";
import { LIST_MAX_ITEMS, LIST_MAX_LENGTH, sanitizeList } from "@/lib/office/settings";

/** A short list of names, added one at a time and removed with the cross beside each. */
export function ListEditor({
  label,
  placeholder,
  items,
  onChange,
}: {
  label: string;
  placeholder: string;
  items: string[];
  onChange: (items: string[]) => void;
}) {
  const [draft, setDraft] = useState("");
  const id = useId();
  const full = items.length >= LIST_MAX_ITEMS;

  function add() {
    const next = sanitizeList([...items, draft]);
    if (next.length !== items.length) onChange(next);
    setDraft("");
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm text-ink">
        {label}
      </label>
      {items.length ? (
        <ul className="flex flex-col gap-1">
          {items.map((item, i) => (
            <li
              key={item}
              className="flex items-center gap-2 rounded-[var(--radius-md)] border border-rule/40 bg-paper-deep/50 pl-3 text-sm md:border-rule/45"
            >
              <span className="min-w-0 flex-1 break-words py-2">{item}</span>
              <button
                type="button"
                aria-label={`Remove ${item}`}
                onClick={() => onChange(items.filter((_, j) => j !== i))}
                className="min-h-11 min-w-11 rounded-full text-muted transition-colors duration-150 hover:bg-paper-deep/70 hover:text-ink active:scale-95"
              >
                <X className="mx-auto size-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <input
          id={id}
          type="text"
          value={draft}
          maxLength={LIST_MAX_LENGTH}
          disabled={full}
          placeholder={full ? "The list is full" : placeholder}
          onChange={(e) => setDraft(e.target.value)}
          className="min-h-11 min-w-0 flex-1 rounded-[var(--radius-md)] border border-rule/40 bg-paper/75 px-3 text-sm text-ink placeholder:text-muted transition-colors duration-150 hover:border-rule/75 md:border-rule/50"
        />
        <button
          type="submit"
          disabled={full || !draft.trim()}
          className="min-h-11 rounded-full border border-rule/40 bg-paper-deep/50 px-4 font-ui text-sm text-ink transition-[background-color,border-color,transform] duration-150 hover:border-rule/75 hover:bg-paper-deep/80 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 md:border-rule/50"
        >
          Add
        </button>
      </form>
    </div>
  );
}
