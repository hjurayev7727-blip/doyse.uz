# Brend manbalari (deploydan chiqarilgan, 16.11 audit)

`public/brand/` va `public/logo/` dagi 700 KB dan katta, kodda va boshqa ilovalarda havolasi yo'q dizayn manbalari shu yerga ko'chirildi —
Worker assets hajmi kamaydi (public 54 MB → ~21 MB). Kerak bo'lsa `public/` ga qaytarish mumkin.
`logo/emblem.png` (241 KB) ilovada endi ishlatilmaydi (tanishtiruvda Doysecha — `components/v6/alobek.tsx`).
