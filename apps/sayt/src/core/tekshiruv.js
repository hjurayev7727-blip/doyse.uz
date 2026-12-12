// P7 (12.12): brauzerning inglizcha «Please fill out this field» pufagi o'rniga — maydon ostida o'zbekcha xato.
const matn = el => {
  const v = el.validity;
  if (v.valueMissing) return el.type === 'checkbox' ? 'Davom etish uchun belgilang.' : el.tagName === 'SELECT' ? 'Ro‘yxatdan tanlang.' : 'Bu maydonni to‘ldiring.';
  if (v.typeMismatch) return el.type === 'email' ? 'Email manzilini to‘g‘ri yozing (masalan: ism@mail.uz).' : el.type === 'url' ? 'Havolani to‘liq yozing (https:// bilan).' : 'Qiymat noto‘g‘ri.';
  if (v.tooShort) return `Kamida ${el.minLength} ta belgi yozing.`;
  if (v.tooLong) return `Ko‘pi bilan ${el.maxLength} ta belgi.`;
  if (v.rangeUnderflow) return `Eng kami ${el.min}.`;
  if (v.rangeOverflow) return `Eng ko‘pi ${el.max}.`;
  if (v.stepMismatch) return 'Butun son yozing.';
  if (v.badInput) return 'Faqat son yozing.';
  if (v.patternMismatch) return el.title || 'Ko‘rsatilgan formatda yozing.';
  return 'Qiymatni tekshiring.';
};

const joyi = el => el.closest('label, .maydon, .kiritma-guruh') || el;

export function tekshiruvUrnat() {
  document.addEventListener(
    'invalid',
    e => {
      const el = e.target;
      if (!(el instanceof HTMLElement)) return;
      e.preventDefault();
      const j = joyi(el);
      let x = j.nextElementSibling?.classList?.contains('maydon-xato') ? j.nextElementSibling : null;
      if (!x) {
        x = document.createElement('p');
        x.className = 'maydon-xato';
        x.setAttribute('role', 'alert');
        j.after(x);
      }
      x.textContent = matn(el);
      x.hidden = false;
      el.setAttribute('aria-invalid', 'true');
      const birinchi = el.form?.querySelector(':invalid');
      if (!birinchi || birinchi === el) el.focus();
    },
    true,
  );
  const tozala = e => {
    const el = e.target;
    if (!(el instanceof HTMLElement) || !el.hasAttribute('aria-invalid')) return;
    if (el.checkValidity?.()) {
      el.removeAttribute('aria-invalid');
      const x = joyi(el).nextElementSibling;
      if (x?.classList.contains('maydon-xato')) x.hidden = true;
    }
  };
  document.addEventListener('input', tozala, true);
  document.addEventListener('change', tozala, true);
}
