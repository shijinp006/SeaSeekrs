"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Shimmer } from "@/components/Shimmer";
import { BOAT_STATUS_HINT, BOAT_STATUS_LABEL, BOAT_STATUSES, isOnWebsite, type BoatRow, type BoatStatus } from "@/lib/boats";
import { confirmAction, confirmAndRun, toast } from "@/lib/notify";
import { send, type Result } from "@/lib/studio/client";
import { ImageField } from "./ImagePicker";
import { Badge, Icon, ICON_BTN, INPUT, LABEL, LINE, Modal, NAVY, Note } from "./ui";

// The boats of one service, used on the Boats page and inside the form of a service:
// - BoatList: the rows (status, order, edit, delete) and "Add a boat"
// - BoatForm: the window to add or change one
// - BoatsField: BoatList for the service form; a new service keeps its boats here until the service is saved

export type Service = { slug: string; title: string };
export type BoatDraft = Omit<BoatRow, "id" | "sortOrder"> & { id?: string };
type Errors = Record<string, string>;

const TONE: Record<BoatStatus, "good" | "warn" | "calm"> = { AVAILABLE: "good", BOOKED: "warn", MAINTENANCE: "warn", HIDDEN: "calm" };
const aed = new Intl.NumberFormat("en-AE");

export const blankBoat = (serviceSlug: string): BoatDraft => ({
  serviceSlug,
  name: "",
  description: "",
  photo: "",
  length: "",
  capacity: 0,
  pricePerHour: 0,
  status: "AVAILABLE",
});

/** 48 ft · 12 guests · AED 650 / hour */
const factsOf = (b: Pick<BoatRow, "length" | "capacity" | "pricePerHour">) =>
  [b.length, b.capacity ? `${b.capacity} guests` : "", b.pricePerHour ? `AED ${aed.format(b.pricePerHour)} / hour` : ""].filter(Boolean).join(" · ");

/** A boat not saved yet (in the form of a new service) has an id of its own, never sent */
const LOCAL = "local-";
const isLocal = (id: string) => id.startsWith(LOCAL);

// ── the window ──────────────────────────────────────────────────────────────

export function BoatForm({
  initial,
  services,
  heading,
  onSave,
  onClose,
}: {
  initial: BoatDraft;
  /** given: the boat can be moved to another service */
  services?: Service[];
  heading: string;
  onSave: (draft: BoatDraft) => Promise<Result<unknown>>;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const changed = JSON.stringify(draft) !== JSON.stringify(initial);
  const set = <K extends keyof BoatDraft>(key: K, v: BoatDraft[K]) => setDraft((d) => ({ ...d, [key]: v }));

  const close = async () => {
    if (busy) return;
    if (changed && !(await confirmAction({ title: "Close without saving?", text: "Your changes to this boat will be lost.", confirm: "Close", cancel: "Keep editing", danger: true })))
      return;
    onClose();
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation(); // it may sit inside the form of a service
    setBusy(true);
    const r = await onSave(draft);
    setBusy(false);
    if (!r.ok) {
      setErrors(r.fields ?? {});
      toast.error("Not saved", r.error);
    }
  };

  return (
    <Modal title={heading} onClose={close} wide>
      <form onSubmit={save} className="grid gap-5 sm:grid-cols-2" noValidate>
        <Text label="Name" error={errors.name} wide={!services}>
          <input value={draft.name} onChange={(e) => set("name", e.target.value)} maxLength={120} required aria-invalid={!!errors.name} className={INPUT} autoFocus />
        </Text>
        {services && (
          <Text label="Service" error={errors.serviceSlug} hint="The category it is listed under">
            <select value={draft.serviceSlug} onChange={(e) => set("serviceSlug", e.target.value)} className={INPUT}>
              {services.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.title}
                </option>
              ))}
            </select>
          </Text>
        )}
        <Text label="Status" error={errors.status} hint={BOAT_STATUS_HINT[draft.status]}>
          <select value={draft.status} onChange={(e) => set("status", e.target.value as BoatStatus)} className={INPUT}>
            {BOAT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {BOAT_STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </Text>
        <Text label="Length" error={errors.length} hint="Like 48 ft">
          <input value={draft.length} onChange={(e) => set("length", e.target.value)} maxLength={40} className={INPUT} />
        </Text>
        <Text label="Guests" error={errors.capacity} hint="0: not shown">
          <input type="number" min={0} max={500} value={draft.capacity} onChange={(e) => set("capacity", Number(e.target.value))} className={INPUT} />
        </Text>
        <Text label="Price per hour (AED)" error={errors.pricePerHour} hint="0: “Ask for the price”" wide={!!services}>
          <input type="number" min={0} value={draft.pricePerHour} onChange={(e) => set("pricePerHour", Number(e.target.value))} className={INPUT} />
        </Text>
        <Text label="Photo" error={errors.photo} wide group>
          <ImageField value={draft.photo} onChange={(p) => set("photo", p)} optional invalid={!!errors.photo} />
        </Text>
        <Text label="Description" error={errors.description} wide>
          <textarea rows={3} value={draft.description} onChange={(e) => set("description", e.target.value)} maxLength={1000} className={INPUT} />
        </Text>
        <div className="col-span-full flex flex-wrap items-center justify-end gap-3 border-t border-(--rule) pt-5">
          <button type="button" className={LINE} onClick={close} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className={NAVY} disabled={busy || (!!draft.id && !changed)}>
            {busy ? "Saving…" : draft.id ? "Save changes" : "Add boat"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/** One field with its label; `group` for a field of several buttons, which a <label> would click on its own */
function Text({ label, error, hint, wide, group, children }: { label: string; error?: string; hint?: string; wide?: boolean; group?: boolean; children: React.ReactNode }) {
  const Box = group ? "div" : "label";
  return (
    <Box className={`block ${wide ? "col-span-full" : ""}`}>
      <span className={`${LABEL} mb-1.5 block`}>{label}</span>
      {children}
      {(error || hint) && <span className={`mt-1.5 block text-[0.8125rem] ${error ? "text-[#a52a2a]" : "text-(--mute)"}`}>{error ?? hint}</span>}
    </Box>
  );
}

// ── the rows ────────────────────────────────────────────────────────────────

/**
 * The boats of one service. Live (the default): every change is sent at once and is on the website.
 * `local`: nothing is sent; the changes stay in `boats` for whoever saves them later (a service not saved yet).
 */
export function BoatList({
  service,
  boats,
  setBoats,
  services,
  local,
  onMoved,
}: {
  service: Service;
  boats: BoatRow[];
  setBoats: (update: (all: BoatRow[]) => BoatRow[]) => void;
  services?: Service[];
  local?: boolean;
  /** a boat was moved to another service */
  onMoved?: (slug: string) => void;
}) {
  const [editing, setEditing] = useState<BoatDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const shown = boats.filter((b) => b.serviceSlug === service.slug).sort((a, b) => a.sortOrder - b.sortOrder);
  const put = (boat: BoatRow) => setBoats((all) => (all.some((b) => b.id === boat.id) ? all.map((b) => (b.id === boat.id ? boat : b)) : [...all, boat]));

  const save = async ({ id, ...data }: BoatDraft): Promise<Result<unknown>> => {
    if (local) {
      if (!data.name.trim()) return { ok: false, error: "Some fields need another look", fields: { name: "This is required" } };
      const row = { ...data, id: id ?? `${LOCAL}${crypto.randomUUID()}`, sortOrder: id ? shown.find((b) => b.id === id)!.sortOrder : shown.length };
      put(row);
      setEditing(null);
      return { ok: true, data: row };
    }
    const r = await send<BoatRow>(id ? "PATCH" : "POST", `/api/studio/boats${id ? `/${id}` : ""}`, data);
    if (!r.ok) return r;
    put(r.data);
    setEditing(null);
    if (r.data.serviceSlug !== service.slug) onMoved?.(r.data.serviceSlug);
    toast.success(id ? `“${r.data.name}” updated` : `“${r.data.name}” added`, isOnWebsite(r.data.status) ? "It is on the website now." : `${BOAT_STATUS_LABEL[r.data.status]}: not shown on the website.`);
    return r;
  };

  const setStatus = async (boat: BoatRow, status: BoatStatus) => {
    put({ ...boat, status }); // at once; put back if it fails
    if (local) return;
    const r = await send<BoatRow>("PATCH", `/api/studio/boats/${boat.id}`, { status });
    if (!r.ok) {
      put(boat);
      return toast.error("Status not changed", r.error);
    }
    put(r.data);
    toast.success(`${boat.name}: ${BOAT_STATUS_LABEL[status]}`, isOnWebsite(status) ? "Shown on the website." : "Not shown on the website.");
  };

  const move = async (index: number, to: number) => {
    const next = [...shown];
    next.splice(to, 0, ...next.splice(index, 1));
    const moved = next.map((b, i) => ({ ...b, sortOrder: i })).filter((b) => shown.find((s) => s.id === b.id)!.sortOrder !== b.sortOrder);
    setBoats((all) => all.map((b) => moved.find((m) => m.id === b.id) ?? b));
    if (local) return;
    setBusy(true);
    const results = await Promise.all(moved.map((b) => send("PATCH", `/api/studio/boats/${b.id}`, { sortOrder: b.sortOrder })));
    setBusy(false);
    const failed = results.find((r) => !r.ok);
    if (failed && !failed.ok) toast.error("Order not saved", failed.error);
    else toast.success("Order saved");
  };

  const remove = async (boat: BoatRow) => {
    const ask = { title: "Delete this boat?", confirm: "Yes, delete it", danger: true };
    if (local) {
      if (await confirmAction({ ...ask, text: `“${boat.name}” will not be added.` })) setBoats((all) => all.filter((b) => b.id !== boat.id));
      return;
    }
    const done = await confirmAndRun({
      ...ask,
      text: `“${boat.name}” will be removed from ${service.title} and from the website. This cannot be undone.`,
      run: () => send("DELETE", `/api/studio/boats/${boat.id}`),
    });
    if (!done) return;
    setBoats((all) => all.filter((b) => b.id !== boat.id));
    toast.success(`“${boat.name}” deleted`);
  };

  const open = (boat?: BoatRow) => setEditing(boat ? { ...boat } : blankBoat(service.slug));

  return (
    <>
      <div className="overflow-hidden rounded-[0.9rem] border border-(--rule) bg-white">
        {shown.length ? (
          <ul className="divide-y divide-(--rule)">
            {shown.map((b, i) => (
              <li key={b.id} className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-start gap-x-3 gap-y-3 px-4 py-3.5 sm:flex sm:items-center sm:gap-4">
                <button
                  type="button"
                  onClick={() => open(b)}
                  aria-label={`Edit ${b.name}`}
                  className="relative grid h-14 w-[4.5rem] shrink-0 place-items-center overflow-hidden rounded-[0.6rem] bg-ink/8 focus-visible:outline-2 focus-visible:outline-(--accent) sm:w-20"
                >
                  {b.photo ? <Image src={b.photo} alt="" fill sizes="5rem" className="object-cover" /> : <Icon name="boat" className="size-6 text-(--mute)" />}
                </button>
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-[0.9375rem] font-medium">
                    {b.name}
                    <Badge tone={TONE[b.status]}>{BOAT_STATUS_LABEL[b.status]}</Badge>
                    {isLocal(b.id) && <Badge tone="calm">Added when you save</Badge>}
                  </p>
                  <p className="mt-0.5 truncate text-[0.8125rem] text-(--mute)">{factsOf(b) || "No details yet"}</p>
                </div>
                <div className="col-span-full flex flex-wrap items-center gap-1.5 sm:col-auto">
                  <select aria-label={`Status of ${b.name}`} value={b.status} onChange={(e) => setStatus(b, e.target.value as BoatStatus)} className={`${INPUT} w-auto! py-2!`}>
                    {BOAT_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {BOAT_STATUS_LABEL[s]}
                      </option>
                    ))}
                  </select>
                  <button type="button" className={ICON_BTN} aria-label={`Move ${b.name} up`} disabled={busy || i === 0} onClick={() => move(i, i - 1)}>
                    <Icon name="up" className="size-4" />
                  </button>
                  <button type="button" className={ICON_BTN} aria-label={`Move ${b.name} down`} disabled={busy || i === shown.length - 1} onClick={() => move(i, i + 1)}>
                    <Icon name="down" className="size-4" />
                  </button>
                  <button type="button" className={ICON_BTN} aria-label={`Edit ${b.name}`} onClick={() => open(b)}>
                    <Icon name="pen" className="size-4" />
                  </button>
                  <button type="button" className={ICON_BTN} aria-label={`Delete ${b.name}`} onClick={() => remove(b)}>
                    <Icon name="trash" className="size-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-6 text-center text-[0.9375rem] text-(--mute)">No boats under {service.title || "this service"} yet.</p>
        )}
      </div>
      <button type="button" className={`${LINE} mt-3`} onClick={() => open()}>
        <Icon name="plus" className="size-4" /> Add a boat
      </button>
      {editing && (
        <BoatForm
          initial={editing}
          services={services}
          heading={editing.id ? `Edit ${editing.name || "boat"}` : `Add a boat to ${service.title || "this service"}`}
          onSave={save}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

// ── in the form of a service ────────────────────────────────────────────────

/**
 * The boats of the service in its form. A saved service (`slug`): loaded and changed at once.
 * A new one: kept in `pending` and added by the service form once the service is saved.
 */
export function BoatsField({
  slug,
  title,
  pending,
  setPending,
}: {
  slug: string | null;
  title: string;
  pending: BoatRow[];
  setPending: (update: (all: BoatRow[]) => BoatRow[]) => void;
}) {
  const [boats, setBoats] = useState<BoatRow[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!slug) return;
    let gone = false;
    send<BoatRow[]>("GET", `/api/studio/boats?service=${encodeURIComponent(slug)}`).then((r) => {
      if (gone) return;
      if (r.ok) setBoats(r.data);
      else setError(r.error);
    });
    return () => {
      gone = true;
    };
  }, [slug]);

  if (!slug)
    return <BoatList service={{ slug: "", title }} boats={pending} setBoats={setPending} local />;
  if (error) return <Note text={`The boats could not be loaded: ${error}`} bad />;
  if (!boats)
    return (
      <div aria-busy className="space-y-2">
        {[0, 1].map((i) => (
          <Shimmer key={i} className="h-16 w-full rounded-[0.8rem]" />
        ))}
      </div>
    );
  return (
    <BoatList
      service={{ slug, title }}
      boats={boats}
      setBoats={(update) => setBoats((all) => update(all ?? []))}
      onMoved={() => setBoats((all) => all)} // only one service here: a moved boat simply leaves the list
    />
  );
}

/** After a new service is saved: its boats are added under it, in their order. Returns how many failed. */
export async function addPendingBoats(slug: string, pending: BoatRow[]) {
  let failed = 0;
  for (const b of [...pending].sort((x, y) => x.sortOrder - y.sortOrder)) {
    const { name, description, photo, length, capacity, pricePerHour, status } = b; // not its local id and place
    const r = await send("POST", "/api/studio/boats", { name, description, photo, length, capacity, pricePerHour, status, serviceSlug: slug });
    if (!r.ok) failed++;
  }
  return failed;
}
