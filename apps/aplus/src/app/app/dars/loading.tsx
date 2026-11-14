import { ListSkeleton } from "@/components/v6/skeleton";

/** Dars skeleti — v6g: yangi ekran o'lchamida, bitta yaltirash qatlami */
export default function Loading() {
  return <ListSkeleton sec="sec-dars" hero={160} cards={2} />;
}
