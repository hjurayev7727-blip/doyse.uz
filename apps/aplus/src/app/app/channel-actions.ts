"use server";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { channelStatus, type ChannelState } from "@/lib/channel-gate";

/** «A'zo bo'ldim» — keshsiz tekshiruv; birinchi a'zolikda +3 kun Premium */
export async function checkChannel(): Promise<ChannelState> {
  const { profile } = await requireUser();
  const r = await channelStatus(profile.id, profile.telegram_id, true);
  if (r?.member) revalidatePath("/app", "layout");
  return r;
}
