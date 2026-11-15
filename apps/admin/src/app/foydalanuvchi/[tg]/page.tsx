import { redirect } from "next/navigation";
export default async function Old({ params }: { params: Promise<{ tg: string }> }) { redirect(`/odam/${encodeURIComponent((await params).tg)}`); }
