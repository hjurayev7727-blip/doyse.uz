-- Eslatmalar hammaga doim yoqiq (profilda o'chirish tanlovi olib tashlandi, 07.10 qaror)
update public.profiles set notify_morning = true, notify_evening = true where not (notify_morning and notify_evening);
