// Chek yuklash — brauzer tomoni: katta rasmni yuborishdan oldin kichraytiradi, server amali yiqilsa sahifani buzmaydi.
import { RECEIPT_MAX_BYTES } from "@/lib/receipt";

const SHRINK_OVER = 1.5 * 1024 * 1024;
const MAX_SIDE = 2000;

/** Tanlangan chekni joyida tayyorlaydi (katta rasm → JPEG). Xato matnini qaytaradi; hammasi joyida bo'lsa — null. */
export async function fitReceipt(input: HTMLInputElement): Promise<string | null> {
  let file = input.files?.[0];
  if (!file) return null;
  if (file.size > SHRINK_OVER && file.type.startsWith("image/")) {
    try {
      const img = await createImageBitmap(file);
      const k = Math.min(1, MAX_SIDE / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * k);
      canvas.height = Math.round(img.height * k);
      canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
      if (blob && blob.size < file.size) {
        const dt = new DataTransfer();
        dt.items.add(new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }));
        input.files = dt.files;
        file = dt.files[0];
      }
    } catch {
      // kichraytirib bo'lmadi — asl fayl qoladi, pastdagi hajm tekshiruvi hal qiladi
    }
  }
  if (file.size > RECEIPT_MAX_BYTES) {
    input.value = "";
    return "Fayl 5 MB dan katta. Chekning skrinshotini yuboring.";
  }
  return null;
}

/** Server amali kutilmagan javob bersa (tarmoq, hajm limiti) — xato sahifasi o'rniga forma ichida xabar. */
export function safeAction<S extends { ok: boolean; message: string } | null>(fn: (prev: S, form: FormData) => Promise<S>) {
  return async (prev: S, form: FormData): Promise<S> => {
    try {
      return await fn(prev, form);
    } catch (e) {
      if (String((e as { digest?: unknown })?.digest ?? "").startsWith("NEXT_")) throw e; // redirect/notFound — Next o'zi hal qiladi
      return { ok: false, message: "Chek yuborilmadi. Internetni tekshirib, qayta urinib ko‘ring." } as S;
    }
  };
}
