import { notFound } from "next/navigation";
import { LinkList, PageHead } from "./blocks";
import { adminCounts, requireStaff } from "./data";
import { tabsFor, type AdminTab } from "./sections";

/** Bo'lim sahifasi (Odamlar, Kontent, Yana): ichidagi sahifalar ro'yxati, rolga qarab */
export async function Hub({ tab, sub }: { tab: AdminTab["key"]; sub?: string }) {
  const { profile, userId } = await requireStaff();
  const t = tabsFor(profile.role, profile.perms).find((x) => x.key === tab);
  if (!t) notFound();
  const counts = await adminCounts(profile, userId);
  return (
    <div className="space-y-5">
      <PageHead title={t.label} sub={sub} />
      <LinkList links={t.links} counts={counts} />
    </div>
  );
}
