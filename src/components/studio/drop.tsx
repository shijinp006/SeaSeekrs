"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "@/lib/notify";
import { upload, type MediaItem } from "@/lib/studio/client";

// Pictures dragged in from the computer, for every place in the admin panel that takes a picture: the photo fields,
// the lists of photos, the "Choose a picture" window and the library of pictures. Each drops onto its own area.

export const ACCEPT = "image/jpeg,image/png,image/webp,image/avif";
const TYPES = ACCEPT.split(",");

/** The pictures among the files: others (a PDF, a video) are left out, with a word about it */
export function picturesOf(files: FileList | File[] | null | undefined): File[] {
  const all = [...(files ?? [])];
  const ok = all.filter((f) => TYPES.includes(f.type));
  if (ok.length < all.length) toast.error("Not a picture", "Only JPG, PNG, WebP or AVIF pictures can be added.");
  return ok;
}

/** Uploads the pictures one after the other; returns those that were uploaded, in the order given */
export async function uploadAll(files: File[]): Promise<MediaItem[]> {
  const done: MediaItem[] = [];
  for (const f of files) {
    const r = await upload(f);
    if (r.ok) done.push(r.data);
    else toast.error(`“${f.name}” not uploaded`, r.error);
  }
  if (done.length) toast.success(done.length === 1 ? "Picture uploaded" : `${done.length} pictures uploaded`);
  return done;
}

const hasFiles = (e: React.DragEvent) => e.dataTransfer.types.includes("Files");

// A picture dropped next to an area would open in the tab and lose the form: while any area is on the page, a drop
// elsewhere does nothing.
let areas = 0;
const ignore = (e: DragEvent) => {
  if (e.dataTransfer?.types.includes("Files")) e.preventDefault();
};

/**
 * An area that takes pictures dragged onto it: spread `bind` on its element, show `over` while a picture is above it.
 * The innermost area takes the drop (a photo field inside a list of photos replaces that photo, it does not add one).
 */
export function useDrop(onFiles: (files: File[]) => void, off = false) {
  const [over, setOver] = useState(false);
  const depth = useRef(0); // dragenter and dragleave also fire for the children of the area
  const take = useRef(onFiles);
  useEffect(() => {
    take.current = onFiles;
  });

  useEffect(() => {
    if (areas++ === 0) {
      window.addEventListener("dragover", ignore);
      window.addEventListener("drop", ignore);
    }
    return () => {
      if (--areas === 0) {
        window.removeEventListener("dragover", ignore);
        window.removeEventListener("drop", ignore);
      }
    };
  }, []);

  const bind = {
    onDragEnter: (e: React.DragEvent) => {
      if (off || !hasFiles(e)) return;
      e.preventDefault();
      e.stopPropagation();
      depth.current++;
      setOver(true);
    },
    onDragOver: (e: React.DragEvent) => {
      if (off || !hasFiles(e)) return;
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = "copy";
    },
    onDragLeave: (e: React.DragEvent) => {
      if (off || !hasFiles(e)) return;
      e.stopPropagation();
      if (--depth.current <= 0) {
        depth.current = 0;
        setOver(false);
      }
    },
    onDrop: (e: React.DragEvent) => {
      if (off || !hasFiles(e)) return;
      e.preventDefault();
      e.stopPropagation();
      depth.current = 0;
      setOver(false);
      const files = picturesOf(e.dataTransfer.files);
      if (files.length) take.current(files);
    },
  };
  return { over, bind };
}

/** The look of an area while a picture is above it */
export const OVER = "outline-2 outline-dashed outline-offset-2 outline-(--accent) bg-(--accent)/6";
