"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import { useState } from "react";
import { altIssue } from "@/lib/studio/seo";
import { OVER, uploadAll, useDrop } from "./drop";
import { useMedia } from "./media";

import { Icon, ICON_BTN, INPUT, LINE } from "./ui";

// the library of pictures is loaded when it is first opened
export const Picker = dynamic(() => import("./Picker"), { ssr: false });

const DARK = "bg-[#07333b]"; // icons are white

export function ImageField({
  value,
  onChange,
  optional,
  dark,
  invalid,
}: {
  value: string;
  onChange: (path: string) => void;
  optional?: boolean;
  dark?: boolean;
  invalid?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const media = useMedia();
  const known = value ? media?.of(value) : undefined;
  const alt = media?.typed[value] ?? known?.alt ?? "";
  const issue = altIssue(alt);

  // a picture dragged from the computer onto the field is uploaded and takes its place
  const { over, bind } = useDrop(async ([file]) => {
    setBusy(true);
    const [item] = await uploadAll([file]);
    setBusy(false);
    if (!item) return;
    media?.add(item);
    onChange(item.path);
  }, busy);

  return (
    <div className="w-full">
      <div
        {...bind}
        className={`flex w-full flex-wrap items-center gap-4 rounded-[0.7rem] transition-colors ${over ? OVER : invalid ? "outline-2 outline-[#a52a2a]" : ""}`}
      >
        <span className={`relative grid h-20 w-32 shrink-0 place-items-center overflow-hidden rounded-[0.7rem] ${dark ? DARK : "bg-ink/8"}`}>
          {value && <Image src={value} alt="" fill sizes="8rem" className={`${dark ? "object-contain p-3" : "object-cover"} ${busy ? "opacity-40" : ""}`} />}
          {!value && !busy && <Icon name="upload" className="size-5 text-(--mute)" />}
          {busy && <span className="relative text-[0.75rem] font-medium">Uploading…</span>}
        </span>
        <div className="flex flex-col gap-1">
          <button type="button" className={LINE} disabled={busy} onClick={() => setOpen(true)}>
            <Icon name="upload" className="size-4" /> {value ? "Replace photo" : "Upload photo"}
          </button>
          <span className="text-[0.75rem] text-(--mute)">{over ? "Drop to upload" : "or drag a photo here"}</span>
        </div>
        {optional && value && (
          <button type="button" className={ICON_BTN} aria-label="Remove the picture" onClick={() => onChange("")}>
            <Icon name="trash" className="size-4" />
          </button>
        )}
      </div>
      {media && known && !known.decorative && !dark && (
        <label className="mt-2.5 block text-[0.8125rem] text-(--mute)">
          Alt text: what the picture shows, for Google and screen readers
          <input value={alt} onChange={(e) => media.type(value, e.target.value)} className={`${INPUT} mt-1`} />
          <span className={`mt-1 block ${issue ? "text-[#7a4d00]" : "text-[#12633a]"}`}>{issue ?? "Good"}</span>
        </label>
      )}
      {open && (
        <Picker
          onClose={() => setOpen(false)}
          onPick={(m) => {
            media?.add(m);
            onChange(m.path);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}
