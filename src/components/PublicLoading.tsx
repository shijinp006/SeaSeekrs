import { Loading, Shimmer, ShimmerCard, ShimmerText } from "@/components/Shimmer";

/** The website while a page loads: its dark header band, then a grid of cards */
export default function PublicLoading({ cards = 6 }: { cards?: number }) {
  return (
    <Loading label="Loading the page" className="min-h-svh">
      <section data-tone="deep" className="pb-16 pt-40 md:pb-24 md:pt-52">
        <div className="container-x">
          <Shimmer className="h-12 w-[min(34rem,90%)] rounded-lg md:h-16" />
          <ShimmerText lines={2} className="mt-6 max-w-xl" />
        </div>
      </section>
      <section data-tone="foam" className="py-16 md:py-24">
        <div className="container-x">
          <div className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: cards }, (_, i) => (
              <ShimmerCard key={i} />
            ))}
          </div>
        </div>
      </section>
    </Loading>
  );
}
