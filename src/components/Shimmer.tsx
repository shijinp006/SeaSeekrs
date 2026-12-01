// Grey shapes with a light running over them, shown where something is still loading.
// Screen readers hear "Loading" once, from the wrapper, and nothing of the shapes.

type Props = { className?: string };

/** One grey shape: give it its size and roundness with className */
export function Shimmer({ className = "h-4 w-full rounded-md" }: Props) {
  return <span aria-hidden className={`shimmer block ${className}`} />;
}

/** A few lines of text; the last one shorter */
export function ShimmerText({ lines = 3, className = "" }: Props & { lines?: number }) {
  return (
    <span aria-hidden className={`block space-y-2.5 ${className}`}>
      {Array.from({ length: lines }, (_, i) => (
        <Shimmer key={i} className={`h-3.5 rounded ${i === lines - 1 && lines > 1 ? "w-3/5" : "w-full"}`} />
      ))}
    </span>
  );
}

/** Says "Loading" to screen readers and marks what is inside as busy */
export function Loading({ label = "Loading", className = "", children, ...rest }: Props & { label?: string; children: React.ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} role="status" aria-busy="true" aria-live="polite" className={className}>
      <span className="sr-only">{label}…</span>
      {children}
    </div>
  );
}

/** A picture card of the website (blog posts, services) */
export function ShimmerCard() {
  return (
    <span aria-hidden className="block">
      <Shimmer className="aspect-[3/2] w-full rounded-port" />
      <Shimmer className="mt-5 h-3 w-24 rounded" />
      <Shimmer className="mt-3 h-6 w-4/5 rounded-md" />
      <ShimmerText lines={2} className="mt-4" />
    </span>
  );
}

/** The rows of a list in the admin panel or the studio */
export function ShimmerRows({ rows = 5, picture = true }: { rows?: number; picture?: boolean }) {
  return (
    <ul aria-hidden className="divide-y divide-(--rule) rounded-[1.1rem] border border-(--rule) bg-white">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex items-center gap-4 px-5 py-4">
          {picture && <Shimmer className="h-16 w-24 shrink-0 rounded-[0.6rem]" />}
          <span className="min-w-0 flex-1 space-y-2.5">
            <Shimmer className="h-4 w-1/3 rounded" />
            <Shimmer className="h-3 w-2/3 rounded" />
          </span>
          <Shimmer className="hidden h-9 w-24 shrink-0 rounded-full sm:block" />
        </li>
      ))}
    </ul>
  );
}

/** A page of the admin panel or the studio: its heading, a row of buttons and a list */
export function ShimmerPanel({ label = "Loading the page" }: { label?: string }) {
  return (
    <Loading label={label}>
      <div className="mb-8 space-y-3">
        <Shimmer className="h-9 w-64 max-w-full rounded-lg" />
        <Shimmer className="h-4 w-96 max-w-full rounded" />
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        {["w-20", "w-28", "w-24", "w-32"].map((w) => (
          <Shimmer key={w} className={`h-10 rounded-full ${w}`} />
        ))}
      </div>
      <ShimmerRows />
    </Loading>
  );
}
