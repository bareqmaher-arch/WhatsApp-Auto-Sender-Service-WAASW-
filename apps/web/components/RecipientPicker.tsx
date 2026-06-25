"use client";

import { useState } from "react";
import { useApp } from "@/lib/providers";

export interface PickContact { id: string; name: string | null; phone: string | null; }
export interface PickGroup { id: string; subject: string | null; }
export interface PickAudience { id: string; name: string; }

export interface RecipientSelection {
  contacts: Set<string>;
  groups: Set<string>;
  audiences: Set<string>;
}

export function emptySelection(): RecipientSelection {
  return { contacts: new Set(), groups: new Set(), audiences: new Set() };
}

function MultiSelect<T extends { id: string }>({
  title,
  items,
  label,
  selected,
  toggle,
}: {
  title: string;
  items: T[];
  label: (x: T) => string;
  selected: Set<string>;
  toggle: (id: string) => void;
}) {
  const { t } = useApp();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const filtered = query.trim()
    ? items.filter((it) => label(it).toLowerCase().includes(query.trim().toLowerCase()))
    : items;

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between rounded-2xl surface-soft px-4 py-2.5 text-sm"
      >
        <span>
          {title}{" "}
          {selected.size > 0 && <span className="pill-blue">{selected.size}</span>}
        </span>
        <span>{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div className="mt-2 rounded-2xl border border-slate-100 p-2 dark:border-slate-700">
          <input
            className="input mb-2 py-2 text-sm"
            placeholder={t("compose.search")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
          <div className="max-h-44 overflow-auto">
            {items.length === 0 && (
              <p className="p-2 text-xs text-muted">{t("compose.none")}</p>
            )}
            {items.length > 0 && filtered.length === 0 && (
              <p className="p-2 text-xs text-muted">{t("compose.noResults")}</p>
            )}
            {filtered.map((it) => (
              <label
                key={it.id}
                className="flex cursor-pointer items-center gap-2 rounded-xl px-2 py-1.5 hover-surface"
              >
                <input
                  type="checkbox"
                  checked={selected.has(it.id)}
                  onChange={() => toggle(it.id)}
                />
                <span className="text-sm">{label(it)}</span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function RecipientPicker({
  contacts,
  groups,
  audiences,
  value,
  onChange,
}: {
  contacts: PickContact[];
  groups: PickGroup[];
  audiences: PickAudience[];
  value: RecipientSelection;
  onChange: (s: RecipientSelection) => void;
}) {
  const { t } = useApp();

  function toggle(kind: keyof RecipientSelection, id: string) {
    const next: RecipientSelection = {
      contacts: new Set(value.contacts),
      groups: new Set(value.groups),
      audiences: new Set(value.audiences),
    };
    next[kind].has(id) ? next[kind].delete(id) : next[kind].add(id);
    onChange(next);
  }

  return (
    <div className="space-y-3">
      <MultiSelect
        title={t("compose.contacts")}
        items={contacts}
        label={(c) => c.name ?? `+${c.phone}`}
        selected={value.contacts}
        toggle={(id) => toggle("contacts", id)}
      />
      <MultiSelect
        title={t("compose.groups")}
        items={groups}
        label={(g) => g.subject ?? t("aud.group")}
        selected={value.groups}
        toggle={(id) => toggle("groups", id)}
      />
      <MultiSelect
        title={t("compose.audiences")}
        items={audiences}
        label={(a) => a.name}
        selected={value.audiences}
        toggle={(id) => toggle("audiences", id)}
      />
    </div>
  );
}
