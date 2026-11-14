import { ListSkeleton } from "@/components/v6/skeleton";

/** Tayyorlov skeleti — v6g: yangi ekran o'lchamida, bitta yaltirash qatlami */
export default function Loading() {
  return <ListSkeleton sec="sec-tay" hero={130} cards={4} />;
}
