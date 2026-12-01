"use client";

import { useEffect, useState } from "react";
import { Shimmer } from "@/components/Shimmer";
import { AMENITY_ICONS, AmenitySvg, type AmenityRow } from "@/lib/amenities";
import { confirmAction, confirmAndRun, toast } from "@/lib/notify";
import { send } from "@/lib/studio/client";
import { CARD, GOLD, Icon, ICON_BTN, INPUT, LABEL, LINE, Modal, NAVY, Note } from "./ui";

// Amenities (Luxury bathroom, Speaker…) are made once and picked by each service:
// - AmenityManager: the page that lists them, to add, change, order and delete them
// - AmenityPicker: the dropdown in the form of a service, which can also make a new one
// - AmenityForm: the window both use to add or change one

type Draft = { id?: string; icon: string; title: string; text: string };
type Errors = Record<string, string>;

/** Every icon, the tick ("") first */
const ICONS: [string, string][] = [["", "Tick"], ...Object.entries(AMENITY_ICONS).map(([k, v]): [string, string] => [k, v.label])];

// ── the window to add or change one ─────────────────────────────────────────

export function AmenityForm({ initial, onSaved, onClose }: { initial?: AmenityRow; onSaved: (row: AmenityRow) => void; onClose: () => void }) {
  const start: Draft = initial ? { id: initial.id, icon: initial.icon, title: initial.title, text: initial.text } : { icon: "", title: "", text: "" };
  const [draft, setDraft] = useState(start);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const changed = JSON.stringify(draft) !== JSON.stringify(start);

  const close = async () => {
    if (busy) return;
    if (changed && !(await confirmAction({ title: "Close without saving?", text: "This amenity will not be saved.", confirm: "Close", cancel: "Keep editing", danger: true }))) return;
    onClose();
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation(); // it may sit inside the form of a service
    const { id, ...data } = draft;
    setBusy(true);
    const r = await send<AmenityRow>(id ? "PATCH" : "POST", `/api/studio/amenities${id ? `/${id}` : ""}`, data);
    setBusy(false);
    if (!r.ok) {
      setErrors(r.fields ?? {});
      return toast.error("Not saved", r.error);
    }
    toast.success(id ? `“${r.data.title}” updated` : `“${r.data.title}” added`);
    onSaved(r.data);
  };

  return (
    <Modal title={draft.id ? "Edit amenity" : "Add an amenity"} onClose={close} wide>
      <form onSubmit={save} className="space-y-6" noValidate>
        <fieldset>
          <legend className={`${LABEL} mb-2`}>Icon</legend>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
            {ICONS.map(([key, label]) => {
              const on = draft.icon === key;
              return (
                <button
                  key={key || "tick"}
                  type="button"
                  aria-pressed={on}
                  title={label}
                  onClick={() => setDraft((d) => ({ ...d, icon: key }))}
                  className={`flex flex-col items-center gap-1.5 rounded-[0.8rem] border p-2.5 text-[0.6875rem] leading-tight transition-colors ${
                    on ? "border-(--accent) bg-(--accent) text-white" : "border-(--rule) bg-white text-(--mute) hover:border-(--accent) hover:text-ink"
                  }`}
                >
                  <AmenitySvg icon={key} className="size-8" />
                  <span className="line-clamp-2 text-center">{label}</span>
                </button>
              );
            })}
          </div>
          {errors.icon && <p className="mt-1.5 text-[0.8125rem] text-[#a52a2a]">{errors.icon}</p>}
        </fieldset>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block">
            <span className={`${LABEL} mb-1.5 block`}>Name</span>
            <input value={draft.title} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} maxLength={40} placeholder="Luxury bathroom" aria-invalid={!!errors.title} className={INPUT} autoFocus />
            <span className={`mt-1.5 block text-[0.8125rem] ${errors.title ? "text-[#a52a2a]" : "text-(--mute)"}`}>{errors.title ?? "Up to 40 characters"}</span>
          </label>
          <label className="block">
            <span className={`${LABEL} mb-1.5 block`}>Text (optional)</span>
            <input value={draft.text} onChange={(e) => setDraft((d) => ({ ...d, text: e.target.value }))} maxLength={120} placeholder="Enjoy lavish sea-view bathrooms." aria-invalid={!!errors.text} className={INPUT} />
            <span className={`mt-1.5 block text-[0.8125rem] ${errors.text ? "text-[#a52a2a]" : "text-(--mute)"}`}>{errors.text ?? "One short line"}</span>
          </label>
        </div>
        {/* how the card looks on the website */}
        <div className="rounded-[0.9rem] bg-[#0c1a2a] p-5">
          <p className={`${LABEL} mb-3 text-white/60!`}>On the website</p>
          <div className="max-w-xs rounded-[0.9rem] border border-white/12 bg-white/[0.08] p-5 text-white">
            <AmenitySvg icon={draft.icon} className="size-12" />
            <p className="mt-4 font-serif text-[0.95rem] font-semibold">01.</p>
            <p className="font-serif text-[1.25rem] font-bold uppercase italic leading-tight text-[#dcbc7e]">{draft.title || "Name"}</p>
            {draft.text && <p className="mt-2 text-[0.875rem] text-white/85">{draft.text}</p>}
          </div>
        </div>
        <div className="flex flex-wrap justify-end gap-3 border-t border-(--rule) pt-5">
          <button type="button" className={LINE} onClick={close} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className={NAVY} disabled={busy || !changed}>
            {busy ? "Saving…" : draft.id ? "Save changes" : "Add amenity"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ── loading the list ────────────────────────────────────────────────────────

function useAmenityList(initial?: AmenityRow[]) {
  const [rows, setRows] = useState<AmenityRow[] | null>(initial ?? null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (initial) return;
    let gone = false;
    send<AmenityRow[]>("GET", "/api/studio/amenities").then((r) => {
      if (gone) return;
      if (r.ok) setRows(r.data);
      else setError(r.error);
    });
    return () => {
      gone = true;
    };
  }, [initial]);
  const put = (row: AmenityRow) => setRows((all) => (all?.some((a) => a.id === row.id) ? all.map((a) => (a.id === row.id ? row : a)) : [...(all ?? []), row]));
  return { rows, setRows, error, put };
}

// ── the dropdown in the form of a service ───────────────────────────────────

const NEW = "__new";

export function AmenityPicker({ value, onChange, max }: { value: string[]; onChange: (ids: string[]) => void; max: number }) {
  const { rows, error, put } = useAmenityList();
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<AmenityRow | null>(null);

  if (error) return <Note text={`The amenities could not be loaded: ${error}`} bad />;
  if (!rows)
    return (
      <div aria-busy className="flex flex-wrap gap-2">
        {[0, 1, 2].map((i) => (
          <Shimmer key={i} className="h-9 w-36 rounded-full" />
        ))}
      </div>
    );

  const byId = new Map(rows.map((a) => [a.id, a]));
  const chosen = value.filter((id) => byId.has(id)); // deleted ones are dropped on the next save
  const left = rows.filter((a) => !chosen.includes(a.id));
  const full = chosen.length >= max;
  const move = (i: number, to: number) => {
    const next = [...chosen];
    next.splice(to, 0, ...next.splice(i, 1));
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {chosen.length > 0 && (
        <ul className="divide-y divide-(--rule) overflow-hidden rounded-[0.9rem] border border-(--rule)">
          {chosen.map((id, i) => {
            const a = byId.get(id)!;
            return (
              <li key={id} className="flex items-center gap-3 bg-white px-3 py-2">
                <span className="grid size-9 shrink-0 place-items-center rounded-[0.6rem] bg-[#0c1a2a] text-white">
                  <AmenitySvg icon={a.icon} className="size-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.9375rem] font-medium">{a.title}</span>
                  {a.text && <span className="block truncate text-[0.8125rem] text-(--mute)">{a.text}</span>}
                </span>
                <button type="button" className={ICON_BTN} aria-label={`Move ${a.title} up`} disabled={i === 0} onClick={() => move(i, i - 1)}>
                  <Icon name="up" className="size-4" />
                </button>
                <button type="button" className={ICON_BTN} aria-label={`Move ${a.title} down`} disabled={i === chosen.length - 1} onClick={() => move(i, i + 1)}>
                  <Icon name="down" className="size-4" />
                </button>
                <button type="button" className={ICON_BTN} aria-label={`Edit ${a.title}`} title="Edit (for every service)" onClick={() => setEditing(a)}>
                  <Icon name="pen" className="size-4" />
                </button>
                <button type="button" className={ICON_BTN} aria-label={`Remove ${a.title}`} title="Remove from this service" onClick={() => onChange(chosen.filter((x) => x !== id))}>
                  <Icon name="close" className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <select
        aria-label="Add an amenity"
        value=""
        disabled={full}
        onChange={(e) => {
          const v = e.target.value;
          if (v === NEW) setCreating(true);
          else if (v) onChange([...chosen, v]);
        }}
        className={INPUT}
      >
        <option value="" disabled>
          {full ? `At most ${max} amenities` : chosen.length ? "Add another amenity…" : "Choose an amenity…"}
        </option>
        {left.map((a) => (
          <option key={a.id} value={a.id}>
            {a.title}
          </option>
        ))}
        <option value={NEW}>＋ Add a new amenity…</option>
      </select>
      {editing && (
        <AmenityForm
          initial={editing}
          onClose={() => setEditing(null)}
          onSaved={(row) => {
            put(row); // the same amenity in every service: live at once
            setEditing(null);
          }}
        />
      )}
      {creating && (
        <AmenityForm
          onClose={() => setCreating(false)}
          onSaved={(row) => {
            put(row);
            onChange([...chosen, row.id]); // made from here: chosen at once
            setCreating(false);
          }}
        />
      )}
    </div>
  );
}

// ── the Amenities page ──────────────────────────────────────────────────────

export default function AmenityManager({ initial }: { initial: AmenityRow[] }) {
  const { rows, setRows, put } = useAmenityList(initial);
  const [editing, setEditing] = useState<AmenityRow | "new" | null>(null);
  const [busy, setBusy] = useState(false);
  const list = rows ?? [];

  const move = async (i: number, to: number) => {
    const next = [...list];
    next.splice(to, 0, ...next.splice(i, 1));
    const ordered = next.map((a, n) => ({ ...a, sortOrder: n }));
    const changed = ordered.filter((a) => list.find((b) => b.id === a.id)!.sortOrder !== a.sortOrder);
    setRows(ordered);
    setBusy(true);
    const results = await Promise.all(changed.map((a) => send("PATCH", `/api/studio/amenities/${a.id}`, { sortOrder: a.sortOrder })));
    setBusy(false);
    const failed = results.find((r) => !r.ok);
    if (failed && !failed.ok) toast.error("Order not saved", failed.error);
    else toast.success("Order saved");
  };

  const remove = async (a: AmenityRow) => {
    const done = await confirmAndRun({
      title: "Delete this amenity?",
      text: `“${a.title}” will be removed from every service that shows it. This cannot be undone.`,
      confirm: "Yes, delete it",
      danger: true,
      run: () => send("DELETE", `/api/studio/amenities/${a.id}`),
    });
    if (!done) return;
    setRows(list.filter((x) => x.id !== a.id));
    toast.success(`“${a.title}” deleted`);
  };

  return (
    <>
      <div className="mb-5 flex justify-end">
        <button type="button" className={`${GOLD} max-sm:w-full`} onClick={() => setEditing("new")}>
          <Icon name="plus" className="size-4" /> Add amenity
        </button>
      </div>
      <div className={`${CARD} overflow-hidden`}>
        {list.length ? (
          <ul className="divide-y divide-(--rule)">
            {list.map((a, i) => (
              <li key={a.id} className="flex items-center gap-4 px-4 py-3.5 sm:px-5">
                <span className="grid size-12 shrink-0 place-items-center rounded-[0.8rem] bg-[#0c1a2a] text-white">
                  <AmenitySvg icon={a.icon} className="size-8" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.9375rem] font-medium">{a.title}</span>
                  <span className="block truncate text-[0.8125rem] text-(--mute)">{a.text || "No text"}</span>
                </span>
                <button type="button" className={ICON_BTN} aria-label={`Move ${a.title} up`} disabled={busy || i === 0} onClick={() => move(i, i - 1)}>
                  <Icon name="up" className="size-4" />
                </button>
                <button type="button" className={ICON_BTN} aria-label={`Move ${a.title} down`} disabled={busy || i === list.length - 1} onClick={() => move(i, i + 1)}>
                  <Icon name="down" className="size-4" />
                </button>
                <button type="button" className={ICON_BTN} aria-label={`Edit ${a.title}`} onClick={() => setEditing(a)}>
                  <Icon name="pen" className="size-4" />
                </button>
                <button type="button" className={ICON_BTN} aria-label={`Delete ${a.title}`} onClick={() => remove(a)}>
                  <Icon name="trash" className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="p-8 text-center">
            <p className="text-(--mute)">No amenities yet. Add the first one, then pick it in a service.</p>
            <button type="button" className={`${LINE} mt-4`} onClick={() => setEditing("new")}>
              <Icon name="plus" className="size-4" /> Add amenity
            </button>
          </div>
        )}
      </div>
      {editing && (
        <AmenityForm
          initial={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={(row) => {
            put(row);
            setEditing(null);
          }}
        />
      )}
    </>
  );
}
