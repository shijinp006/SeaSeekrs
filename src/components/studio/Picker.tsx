"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Loading, Shimmer } from "@/components/Shimmer";
import { send, type MediaItem } from "@/lib/studio/client";
import { ACCEPT, OVER, picturesOf, uploadAll, useDrop } from "./drop";
import { GOLD, Icon, INPUT, Modal, Note } from "./ui";

export default function Picker({ onPick, onClose }: { onPick: (item: MediaItem) => void; onClose: () => void }) {
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let gone = false;
    send<MediaItem[]>("GET", "/api/studio/media").then((r) => {
      if (gone) return;
      if (r.ok) setItems(r.data);
      else setError(r.error);
    });
    return () => {
      gone = true;
    };
  }, []);

  // a picture chosen or dropped from the computer is uploaded and chosen
  const add = async (files: File[]) => {
    if (!files.length) return;
    setBusy(true);
    setError("");
    const [item] = await uploadAll(files.slice(0, 1));
    setBusy(false);
    if (file.current) file.current.value = "";
    if (!item) return setError("The picture was not uploaded. Try again, or choose another.");
    onPick(item);
  };
  const { over, bind } = useDrop(add, busy);

  const q = query.trim().toLowerCase();
  const shown = items?.filter((m) => !q || `${m.name} ${m.draftAlt ?? m.alt}`.toLowerCase().includes(q));

  return (
    <Modal title="Choose a picture" onClose={onClose} wide>
      <div {...bind} className={`relative -m-2 rounded-[0.9rem] p-2 transition-colors ${over ? OVER : ""}`}>
        {over && (
          <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-[0.9rem] bg-white/80 text-[0.9375rem] font-medium">
            Drop the picture to upload it
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <input aria-label="Search pictures" placeholder="Search by name or alt text" value={query} onChange={(e) => setQuery(e.target.value)} className={`${INPUT} max-w-xs`} />
          <input ref={file} type="file" accept={ACCEPT} className="hidden" onChange={(e) => add(picturesOf(e.target.files))} />
          <button type="button" className={GOLD} disabled={busy} onClick={() => file.current?.click()}>
            <Icon name="upload" /> {busy ? "Uploading…" : "Upload a picture"}
          </button>
          <span className="text-[0.8125rem] text-(--mute)">JPG, PNG, WebP or AVIF. You can also drag one into this window.</span>
        </div>
        {error && (
          <div className="mt-3">
            <Note text={error} bad />
          </div>
        )}
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {shown?.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() => onPick(m)}
                title={m.name}
                className="block w-full text-left outline-offset-2 focus-visible:outline-2 focus-visible:outline-(--accent)"
              >
                <span className={`relative block aspect-[4/3] overflow-hidden rounded-[0.7rem] ${m.decorative ? "bg-[#07333b]" : "bg-ink/8"}`}>
                  <Image src={m.path} alt={m.alt} fill sizes="12rem" className={m.decorative ? "object-contain p-4" : "object-cover"} />
                </span>
                <span className="mt-1.5 block truncate text-[0.8125rem] text-(--mute)">{m.name}</span>
              </button>
            </li>
          ))}
        </ul>
        {!items && !error && (
          <Loading label="Loading the pictures" className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i} className="block">
                <Shimmer className="aspect-[4/3] w-full rounded-[0.7rem]" />
                <Shimmer className="mt-2 h-3 w-3/4 rounded" />
              </span>
            ))}
          </Loading>
        )}
        {shown?.length === 0 && <Note text="No picture matches." />}
      </div>
    </Modal>
  );
}
