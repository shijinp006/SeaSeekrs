import { ShimmerPanel } from "@/components/Shimmer";

/** Shown in the admin panel while the next page loads; the sidebar stays */
export default function Loading() {
  return <ShimmerPanel />;
}
