// Do'stlik taklifi (v8 2-bosqich): /app/dost/<kod> — taklif qilganning ismi («Ism F.») va «Do'st bo'lish».
import type { Metadata } from "next";
import Link from "next/link";
import { Alobek } from "@/components/v6/alobek";
import { requireUser } from "@/lib/auth";
import { codeOwner } from "@/lib/social";
import { acceptFriend } from "../../v8-actions";
import { Ico } from "@/components/ico";

export const metadata: Metadata = { title: "Do‘stlik taklifi" };

export default async function Dost({ params }: PageProps<"/app/dost/[kod]">) {
  const { userId } = await requireUser();
  const { kod } = await params;
  const owner = await codeOwner(kod);
  return (
    <div className="mx-auto max-w-lg">
      <div className="P" data-lg="off">
        {!owner ? (
          <div className="say"><b>Havola eskirgan</b>Do‘stingizdan yangi havola so‘rang.</div>
        ) : owner.id === userId ? (
          <div className="say"><b>Bu sizning havolangiz</b>Uni do‘stingizga yuboring — u bosgach, do‘st bo‘lasiz.</div>
        ) : (
          <>
            <div className="say"><b>{owner.name} sizni do‘st qilmoqchi</b>Birga juft seriya qiling va duelda bellashing — g‘olibga 🪙 10.</div>
            <Alobek mood="joy" className="dcs big" />
            <form action={acceptFriend}><input type="hidden" name="code" value={kod} /><button className="pbtn yl"><Ico e="🤝" /> Do‘st bo‘lish</button></form>
          </>
        )}
        <Link className="pbtn wh lg-b" href="/app">Bosh sahifa</Link>
      </div>
    </div>
  );
}
