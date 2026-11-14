import { ListSkeleton } from "@/components/v6/skeleton";

/** A+ skeleti — v6g: yangi ekran o'lchamida, bitta yaltirash qatlami */
export default function Loading() {
  return <ListSkeleton sec="sec-aplus" hero={160} cards={3} />;
}
