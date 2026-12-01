// What a service provides on board (bathroom, bed, speaker…): the icons an editor chooses from.
// Line drawings on a 48 × 48 grid, drawn with the stroke of the text colour.

export const AMENITY_ICONS = {
  bath: { label: "Bathroom", path: "M6 24h36v4a10 10 0 0 1-10 10H16A10 10 0 0 1 6 28zM10 24V10a4 4 0 0 1 8 0M14 38l-2 4M34 38l2 4M15 14h6" },
  bed: { label: "Bed / cabin", path: "M6 36V18a3 3 0 0 1 3-3h30a3 3 0 0 1 3 3v18M6 30h36M6 36v4M42 36v4M11 24v-4h10v4M27 24v-4h10v4M6 24h36" },
  speaker: { label: "Speaker", path: "M14 6h20v36H14zM24 31a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM24 12h.01M24 37h.01" },
  music: { label: "Music", path: "M18 36V10l20-4v26M18 36a5 5 0 1 1-10 0 5 5 0 0 1 10 0zM38 32a5 5 0 1 1-10 0 5 5 0 0 1 10 0z" },
  tv: { label: "TV", path: "M5 10h38v24H5zM16 42h16M24 34v8" },
  aircon: { label: "Air conditioner", path: "M5 12h38v14H5zM5 21h38M33 16h5M14 31l-2 6M20 31v6M28 31v6M34 31l2 6" },
  microwave: { label: "Microwave / kitchen", path: "M5 10h38v26H5zM9 14h24v18H9zM37 16v4M37 26h.01M12 40h4M32 40h4" },
  meals: { label: "Meals", path: "M14 6v14a4 4 0 0 0 8 0V6M18 6v36M34 42V6c-4 2-6 8-6 14h6" },
  drinks: { label: "Drinks", path: "M12 8h24L24 24zM24 24v16M16 40h16" },
  bbq: { label: "BBQ", path: "M8 18h32a16 16 0 0 1-32 0zM16 32l-4 10M32 32l4 10M24 34v8M18 5c-2 3 2 5 0 8M26 5c-2 3 2 5 0 8" },
  safe: { label: "Safe storage", path: "M8 6h32v32H8zM24 29a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM24 19v3M14 38v4M34 38v4M36 18v8" },
  wifi: { label: "Wi-Fi", path: "M6 18a26 26 0 0 1 36 0M12 24a17 17 0 0 1 24 0M18 30a8 8 0 0 1 12 0M24 37h.01" },
  shower: { label: "Shower", path: "M10 42V12a6 6 0 0 1 12 0M16 18h12l-6-6zM18 24v2M22 24v2M26 24v2M20 30v2M24 30v2" },
  safety: { label: "Life jackets / safety", path: "M24 42a18 18 0 1 0 0-36 18 18 0 0 0 0 36zM24 32a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM11 11l7 7M37 11l-7 7M11 37l7-7M37 37l-7-7" },
  fishing: { label: "Fishing gear", path: "M12 6v30a6 6 0 0 0 12 0v-4M12 6l26 10v16M38 32a3 3 0 1 1-3 3" },
  snorkel: { label: "Snorkelling", path: "M6 18h26v10a4 4 0 0 1-4 4h-4l-3-4-3 4h-8a4 4 0 0 1-4-4zM38 8v26a6 6 0 0 1-6 6h-6" },
  sun: { label: "Sundeck", path: "M24 32a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM24 6v4M24 38v4M6 24h4M38 24h4M11 11l3 3M34 34l3 3M11 37l3-3M34 14l3-3" },
  crew: { label: "Captain & crew", path: "M10 18h28l-2-8H12zM14 18a10 10 0 0 0 20 0M10 42a14 14 0 0 1 28 0M22 13h4" },
  camera: { label: "Photographer", path: "M5 14h10l3-5h12l3 5h10v24H5zM24 33a8 8 0 1 0 0-16 8 8 0 0 0 0 16z" },
} as const;

export type AmenityIcon = keyof typeof AMENITY_ICONS;

/** One amenity as it is kept */
export type AmenityRow = { id: string; icon: string; title: string; text: string; sortOrder: number };

/** No icon chosen (and anything unknown): a tick */
const TICK = "M10 25l9 9 19-19";

export const amenityPath = (icon: string) => AMENITY_ICONS[icon as AmenityIcon]?.path ?? TICK;

export function AmenitySvg({ icon, className = "size-12" }: { icon: string; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round">
      <path d={amenityPath(icon)} />
    </svg>
  );
}
