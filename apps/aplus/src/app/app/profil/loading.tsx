import { ListSkeleton } from "@/components/v6/skeleton";

/** Profil skeleti — v6g: yangi ekran o'lchamida, bitta yaltirash qatlami */
export default function Loading() {
  return <ListSkeleton sec="sec-prof" hero={120} cards={3} />;
}
