-- v13: indekslar — «Xatolarim» (qans WHERE tg = ?) va guruh turniri yakuni (qpoll WHERE chat = ? AND ts >= ?) to'liq jadvalni o'qimasin
CREATE INDEX IF NOT EXISTS qans_tg ON qans(tg, ts);
CREATE INDEX IF NOT EXISTS qpoll_chat ON qpoll(chat, ts);
