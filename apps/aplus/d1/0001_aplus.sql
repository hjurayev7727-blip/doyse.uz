-- A+ D1 sxemasi. AVTOMATIK: npx tsx scripts/d1/introspect.mts (supabase/migrations dan). Qo'lda tahrirlamang.
-- Postgres CHECK, RLS, trigger va funksiyalar bu yerga ko'chmaydi: docs/D1-KOCHIRISH.md ga qarang.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS "profiles" (
  "id" TEXT PRIMARY KEY,
  "full_name" TEXT NOT NULL DEFAULT '',
  "avatar_url" TEXT,
  "role" TEXT NOT NULL DEFAULT 'student' CHECK ("role" IN ('student','teacher','author','reviewer','admin')),
  "goal" TEXT CHECK ("goal" IN ('abituriyent','oqituvchi','boshqa')),
  "region" TEXT,
  "script" TEXT NOT NULL DEFAULT 'latin' CHECK ("script" IN ('latin','cyrillic')),
  "telegram_id" INTEGER,
  "telegram_username" TEXT,
  "streak_days" INTEGER NOT NULL DEFAULT 0,
  "streak_best" INTEGER NOT NULL DEFAULT 0,
  "last_active_on" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "bot_enabled" INTEGER NOT NULL DEFAULT 0 CHECK ("bot_enabled" IN (0,1)),
  "notify_morning" INTEGER NOT NULL DEFAULT 1 CHECK ("notify_morning" IN (0,1)),
  "notify_evening" INTEGER NOT NULL DEFAULT 1 CHECK ("notify_evening" IN (0,1)),
  "leaderboard_visible" INTEGER NOT NULL DEFAULT 1 CHECK ("leaderboard_visible" IN (0,1)),
  "diagnostic_at" TEXT,
  "trial_used_at" TEXT,
  "trial_notice" TEXT,
  "bot_pay_plan" TEXT,
  "bot_pay_at" TEXT,
  "ref_code" TEXT,
  "partner" INTEGER NOT NULL DEFAULT 0 CHECK ("partner" IN (0,1)),
  "partner_payout" TEXT NOT NULL DEFAULT 'premium',
  "trial_offer_until" TEXT,
  "bot_pay_file" TEXT,
  "bot_pay_file_at" TEXT,
  "bot_pay_reminded_at" TEXT,
  "fake_receipts" INTEGER NOT NULL DEFAULT 0,
  "onboarded_at" TEXT,
  "phone" TEXT,
  "blocked_at" TEXT,
  "blocked_reason" TEXT,
  "perms" TEXT NOT NULL DEFAULT '[]',
  "teacher_share" INTEGER,
  "discount_code" TEXT,
  "discount_pct" INTEGER,
  "discount_scope" TEXT,
  "discount_until" TEXT,
  "diag_reminded_at" TEXT,
  "limit_offer_at" TEXT,
  "checkout_at" TEXT,
  "checkout_kind" TEXT,
  "checkout_ref" TEXT,
  "checkout_via" TEXT,
  "pay_nudge_1h_at" TEXT,
  "pay_nudge_24h_at" TEXT,
  "comeback_offer_at" TEXT,
  "discount_reminded_until" TEXT,
  "discount_min_uzs" INTEGER,
  "channel_member" INTEGER CHECK ("channel_member" IN (0,1)),
  "channel_checked_at" TEXT,
  "channel_bonus_at" TEXT,
  UNIQUE ("ref_code"),
  UNIQUE ("telegram_id"),
  CHECK (((checkout_kind IS NULL) OR (checkout_kind IN ('premium', 'dars')))),
  CHECK (((checkout_via IS NULL) OR (checkout_via IN ('bot', 'card', 'payme', 'stars')))),
  CHECK ((partner_payout IN ('premium', 'cash'))),
  CHECK (((phone IS NULL) OR ((length(phone) >= 7) AND (length(phone) <= 20)))),
  CHECK (((teacher_share >= 0) AND (teacher_share <= 100)))
);
-- KO'CHMAGAN CHECK (profiles): CHECK ((ref_code ~ '^[a-z0-9]{6,16}$'::text))
CREATE INDEX IF NOT EXISTS "profiles_checkout_at_idx" ON "profiles" (checkout_at) WHERE (checkout_at IS NOT NULL);
CREATE INDEX IF NOT EXISTS "profiles_discount_until_idx" ON "profiles" (discount_until) WHERE (discount_code IS NOT NULL);

CREATE TABLE IF NOT EXISTS "admin_log" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "actor" TEXT,
  "action" TEXT NOT NULL,
  "target" TEXT,
  "detail" TEXT NOT NULL DEFAULT '{}',
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("actor") REFERENCES "profiles" ("id") ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS "admin_log_created_idx" ON "admin_log" (created_at DESC);

CREATE TABLE IF NOT EXISTS "ads_spend" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "source" TEXT NOT NULL,
  "day" TEXT NOT NULL,
  "amount_uzs" INTEGER NOT NULL,
  "note" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK ((amount_uzs > 0))
);
-- KO'CHMAGAN CHECK (ads_spend): CHECK ((source ~ '^[a-z0-9_]{1,40}$'::text))
CREATE INDEX IF NOT EXISTS "ads_spend_source" ON "ads_spend" (source);

CREATE TABLE IF NOT EXISTS "ai_usage" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "user_id" TEXT,
  "purpose" TEXT NOT NULL,
  "model" TEXT NOT NULL,
  "input_tokens" INTEGER NOT NULL,
  "output_tokens" INTEGER NOT NULL,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS "announcements" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL DEFAULT '',
  "tag" TEXT NOT NULL DEFAULT 'yangilik',
  "button_text" TEXT,
  "action" TEXT,
  "color" TEXT NOT NULL DEFAULT 'gold',
  "carousel" INTEGER NOT NULL DEFAULT 0 CHECK ("carousel" IN (0,1)),
  "audience" TEXT NOT NULL DEFAULT 'all',
  "starts_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "ends_at" TEXT,
  "status" TEXT NOT NULL DEFAULT 'draft',
  "views" INTEGER NOT NULL DEFAULT 0,
  "clicks" INTEGER NOT NULL DEFAULT 0,
  "created_by" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("created_by") REFERENCES "profiles" ("id") ON DELETE SET NULL,
  CHECK ((audience IN ('all', 'premium', 'free'))),
  CHECK ((length(body) <= 600)),
  CHECK ((length(button_text) <= 40)),
  CHECK (((ends_at IS NULL) OR (ends_at > starts_at))),
  CHECK ((color IN ('gold', 'blue', 'green', 'purple', 'red', 'navy'))),
  CHECK ((status IN ('draft', 'active', 'archived'))),
  CHECK ((tag IN ('yangilik', 'musobaqa', 'aksiya', 'hamkor'))),
  CHECK (((length(title) >= 3) AND (length(title) <= 120)))
);
-- KO'CHMAGAN CHECK (announcements): CHECK (((action IS NULL) OR (action ~ '^(/app[A-Za-z0-9/_?=&-]*|startapp=[A-Za-z0-9_-]{1,64}|tg:[A-Za-z0-9_]{5,32}(\?startapp=[A-Za-z0-9_-]{1,64})?)$'::text)))
CREATE INDEX IF NOT EXISTS "announcements_live_idx" ON "announcements" (status, starts_at DESC);

CREATE TABLE IF NOT EXISTS "announcement_seen" (
  "user_id" TEXT NOT NULL,
  "announcement_id" INTEGER NOT NULL,
  "seen_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "clicked_at" TEXT,
  PRIMARY KEY ("user_id", "announcement_id"),
  FOREIGN KEY ("announcement_id") REFERENCES "announcements" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "app_settings" (
  "key" TEXT PRIMARY KEY,
  "value" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "updated_by" TEXT,
  FOREIGN KEY ("updated_by") REFERENCES "profiles" ("id")
);

CREATE TABLE IF NOT EXISTS "documents" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "number" INTEGER NOT NULL,
  "code" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "short_title" TEXT,
  "lex_url" TEXT,
  "priority" TEXT,
  "module" INTEGER,
  "adopted_on" TEXT,
  "revised_on" TEXT,
  UNIQUE ("code"),
  UNIQUE ("number"),
  CHECK (((module >= 1) AND (module <= 5))),
  CHECK ((priority IN ('A', 'B', 'C')))
);

CREATE TABLE IF NOT EXISTS "articles" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "document_id" INTEGER NOT NULL,
  "number" TEXT NOT NULL,
  "title" TEXT,
  "body" TEXT NOT NULL,
  "revised_on" TEXT,
  UNIQUE ("document_id", "number"),
  FOREIGN KEY ("document_id") REFERENCES "documents" ("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "course_plans" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "title" TEXT NOT NULL,
  "owner_id" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("owner_id") REFERENCES "profiles" ("id") ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS "course_items" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "plan_id" INTEGER NOT NULL,
  "day" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "doc_numbers" TEXT NOT NULL DEFAULT '[]',
  "test_count" INTEGER NOT NULL,
  "written_count" INTEGER NOT NULL DEFAULT 0,
  "source_day" TEXT,
  UNIQUE ("plan_id", "day", "kind"),
  FOREIGN KEY ("plan_id") REFERENCES "course_plans" ("id") ON DELETE CASCADE,
  CHECK ((kind IN ('quiz', 'vazifa', 'haftalik', 'modul'))),
  CHECK (((test_count >= 1) AND (test_count <= 60))),
  CHECK (((written_count >= 0) AND (written_count <= 30)))
);
CREATE INDEX IF NOT EXISTS "course_items_plan_day" ON "course_items" (plan_id, day);

CREATE TABLE IF NOT EXISTS "groups" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "teacher_id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "invite_code" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-'||substr('89ab',1+(abs(random())%4),1)||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6)))),
  "grants_premium" INTEGER NOT NULL DEFAULT 0 CHECK ("grants_premium" IN (0,1)),
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "free_code" TEXT NOT NULL DEFAULT (lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-'||substr('89ab',1+(abs(random())%4),1)||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6)))),
  "accepts_requests" INTEGER NOT NULL DEFAULT 1 CHECK ("accepts_requests" IN (0,1)),
  "archived_at" TEXT,
  "seats" INTEGER,
  "options" TEXT,
  "tg_chat_id" INTEGER,
  "tg_title" TEXT,
  "billing_day" INTEGER,
  "quiz_days" TEXT NOT NULL,
  "personal_care" INTEGER NOT NULL DEFAULT 0 CHECK ("personal_care" IN (0,1)),
  UNIQUE ("free_code"),
  UNIQUE ("invite_code"),
  FOREIGN KEY ("teacher_id") REFERENCES "profiles" ("id") ON DELETE CASCADE,
  CHECK (((billing_day >= 1) AND (billing_day <= 28))),
  CHECK (((seats IS NULL) OR ((seats >= 1) AND (seats <= 1000))))
);

CREATE TABLE IF NOT EXISTS "exam_templates" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "slug" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "duration_min" INTEGER NOT NULL,
  "blueprint" TEXT NOT NULL,
  "raw_max" REAL NOT NULL,
  "scale_max" REAL NOT NULL,
  "grades" TEXT NOT NULL,
  "is_active" INTEGER NOT NULL DEFAULT 1 CHECK ("is_active" IN (0,1)),
  UNIQUE ("slug")
);

CREATE TABLE IF NOT EXISTS "spec_sections" (
  "code" TEXT PRIMARY KEY,
  "parent" TEXT,
  "title" TEXT NOT NULL,
  "sort" INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS "topics" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "parent_id" INTEGER,
  "document_id" INTEGER,
  "spec_code" TEXT,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "sort" INTEGER NOT NULL DEFAULT 0,
  UNIQUE ("slug"),
  FOREIGN KEY ("document_id") REFERENCES "documents" ("id") ON DELETE SET NULL,
  FOREIGN KEY ("parent_id") REFERENCES "topics" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("spec_code") REFERENCES "spec_sections" ("code") ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS "topics_parent_idx" ON "topics" (parent_id);

CREATE TABLE IF NOT EXISTS "assignments" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "group_id" INTEGER NOT NULL,
  "title" TEXT NOT NULL,
  "mode" TEXT NOT NULL CHECK ("mode" IN ('practice','mock','review','daily','contest','assignment')),
  "topic_id" INTEGER,
  "template_id" INTEGER,
  "question_count" INTEGER,
  "due_at" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "course_item_id" INTEGER,
  "kind" TEXT NOT NULL DEFAULT 'custom',
  "doc_numbers" TEXT,
  "written_count" INTEGER NOT NULL DEFAULT 0,
  "guide" TEXT,
  FOREIGN KEY ("course_item_id") REFERENCES "course_items" ("id") ON DELETE SET NULL,
  FOREIGN KEY ("group_id") REFERENCES "groups" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("template_id") REFERENCES "exam_templates" ("id"),
  FOREIGN KEY ("topic_id") REFERENCES "topics" ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "assignments_course_item" ON "assignments" (group_id, course_item_id) WHERE (course_item_id IS NOT NULL);

CREATE TABLE IF NOT EXISTS "mock_variants" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "number" INTEGER NOT NULL,
  "title" TEXT NOT NULL,
  "plan" TEXT NOT NULL,
  "is_free" INTEGER NOT NULL DEFAULT 0 CHECK ("is_free" IN (0,1)),
  "is_active" INTEGER NOT NULL DEFAULT 1 CHECK ("is_active" IN (0,1)),
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE ("number"),
  CHECK (((number >= 1) AND (number <= 99)))
);

CREATE TABLE IF NOT EXISTS "attempts" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-'||substr('89ab',1+(abs(random())%4),1)||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6)))),
  "user_id" TEXT NOT NULL,
  "mode" TEXT NOT NULL CHECK ("mode" IN ('practice','mock','review','daily','contest','assignment')),
  "template_id" INTEGER,
  "topic_id" INTEGER,
  "assignment_id" INTEGER,
  "question_ids" TEXT NOT NULL,
  "started_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "deadline_at" TEXT,
  "finished_at" TEXT,
  "raw_score" REAL,
  "scaled_score" REAL,
  "grade" TEXT,
  "correct_count" INTEGER,
  "breakdown" TEXT,
  "plan" TEXT,
  "variant_id" INTEGER,
  "label" TEXT,
  "leaves" INTEGER NOT NULL DEFAULT 0,
  "flagged" INTEGER NOT NULL DEFAULT 0 CHECK ("flagged" IN (0,1)),
  "q_seen" TEXT NOT NULL DEFAULT '{}',
  FOREIGN KEY ("assignment_id") REFERENCES "assignments" ("id") ON DELETE SET NULL,
  FOREIGN KEY ("template_id") REFERENCES "exam_templates" ("id"),
  FOREIGN KEY ("topic_id") REFERENCES "topics" ("id"),
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("variant_id") REFERENCES "mock_variants" ("id") ON DELETE SET NULL,
  CHECK ((label IN ('diagnostic', 'smart', 'blitz', 'duel')))
);
CREATE INDEX IF NOT EXISTS "attempts_assignment_idx" ON "attempts" (assignment_id) WHERE (assignment_id IS NOT NULL);
CREATE INDEX IF NOT EXISTS "attempts_user_id_idx" ON "attempts" (user_id);
CREATE INDEX IF NOT EXISTS "attempts_user_idx" ON "attempts" (user_id, started_at DESC);

CREATE TABLE IF NOT EXISTS "questions" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "type" TEXT NOT NULL CHECK ("type" IN ('single','multi','matching','ordering','fill_blank','case','open')),
  "stem" TEXT NOT NULL,
  "context" TEXT,
  "payload" TEXT NOT NULL DEFAULT '{}',
  "answer" TEXT NOT NULL,
  "explanation" TEXT,
  "rubric" TEXT,
  "article_ids" TEXT NOT NULL DEFAULT '[]',
  "source_note" TEXT,
  "topic_id" INTEGER,
  "document_id" INTEGER,
  "difficulty" INTEGER NOT NULL DEFAULT 2,
  "irt_b" REAL,
  "cognitive" TEXT,
  "status" TEXT NOT NULL DEFAULT 'draft' CHECK ("status" IN ('draft','review','published','archived')),
  "source" TEXT NOT NULL DEFAULT 'author' CHECK ("source" IN ('import','author','ai')),
  "legacy_key" TEXT,
  "author_id" TEXT,
  "reviewer_id" TEXT,
  "version" INTEGER NOT NULL DEFAULT 1,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "pool" TEXT NOT NULL DEFAULT 'practice',
  UNIQUE ("legacy_key"),
  FOREIGN KEY ("author_id") REFERENCES "profiles" ("id") ON DELETE SET NULL,
  FOREIGN KEY ("document_id") REFERENCES "documents" ("id") ON DELETE SET NULL,
  FOREIGN KEY ("reviewer_id") REFERENCES "profiles" ("id") ON DELETE SET NULL,
  FOREIGN KEY ("topic_id") REFERENCES "topics" ("id") ON DELETE SET NULL,
  CHECK ((cognitive IN ('quyi', 'yuqori'))),
  CHECK (((difficulty >= 1) AND (difficulty <= 3))),
  CHECK ((pool IN ('practice', 'variant')))
);
CREATE INDEX IF NOT EXISTS "questions_doc_idx" ON "questions" (document_id) WHERE (status = 'published');
CREATE INDEX IF NOT EXISTS "questions_pool_idx" ON "questions" (pool) WHERE (status = 'published');
CREATE INDEX IF NOT EXISTS "questions_status_idx" ON "questions" (status);
CREATE INDEX IF NOT EXISTS "questions_topic_idx" ON "questions" (topic_id) WHERE (status = 'published');

CREATE TABLE IF NOT EXISTS "attempt_answers" (
  "attempt_id" TEXT NOT NULL,
  "question_id" INTEGER NOT NULL,
  "response" TEXT NOT NULL,
  "is_correct" INTEGER CHECK ("is_correct" IN (0,1)),
  "points" REAL NOT NULL DEFAULT 0,
  "time_ms" INTEGER,
  "ai_feedback" TEXT,
  "answered_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY ("attempt_id", "question_id"),
  FOREIGN KEY ("attempt_id") REFERENCES "attempts" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("question_id") REFERENCES "questions" ("id")
);
CREATE INDEX IF NOT EXISTS "attempt_answers_answered_at_idx" ON "attempt_answers" (answered_at);
CREATE INDEX IF NOT EXISTS "attempt_answers_question_idx" ON "attempt_answers" (question_id);

CREATE TABLE IF NOT EXISTS "attempt_joker_uses" (
  "attempt_id" TEXT NOT NULL,
  "question_id" INTEGER NOT NULL,
  "kind" TEXT NOT NULL,
  "seq" INTEGER NOT NULL,
  "gone" TEXT,
  "paid" INTEGER NOT NULL DEFAULT 0 CHECK ("paid" IN (0,1)),
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY ("attempt_id", "question_id", "kind"),
  FOREIGN KEY ("attempt_id") REFERENCES "attempts" ("id") ON DELETE CASCADE,
  CHECK ((kind IN ('50', 'mod')))
);

CREATE TABLE IF NOT EXISTS "attempt_jokers" (
  "attempt_id" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "n" INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY ("attempt_id", "kind"),
  FOREIGN KEY ("attempt_id") REFERENCES "attempts" ("id") ON DELETE CASCADE,
  CHECK ((kind IN ('50', 'mod')))
);

CREATE TABLE IF NOT EXISTS "badges" (
  "code" TEXT PRIMARY KEY,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "icon" TEXT
);

CREATE TABLE IF NOT EXISTS "bot_chats" (
  "chat_id" INTEGER PRIMARY KEY,
  "title" TEXT,
  "type" TEXT,
  "status" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS "bot_deletions" (
  "chat_id" INTEGER NOT NULL,
  "message_id" INTEGER NOT NULL,
  "delete_at" TEXT NOT NULL,
  PRIMARY KEY ("chat_id", "message_id")
);

CREATE TABLE IF NOT EXISTS "group_homeworks" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "chat_id" INTEGER NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "due_at" TEXT NOT NULL,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "group_id" INTEGER,
  "topic" TEXT,
  "questions" TEXT NOT NULL DEFAULT '[]',
  "materials" TEXT NOT NULL DEFAULT '[]',
  "day" TEXT,
  "key_numbers" TEXT NOT NULL DEFAULT '[]',
  FOREIGN KEY ("group_id") REFERENCES "groups" ("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "group_homeworks_day" ON "group_homeworks" (group_id, day);
CREATE INDEX IF NOT EXISTS "group_homeworks_group" ON "group_homeworks" (group_id, created_at DESC);

CREATE TABLE IF NOT EXISTS "bot_hw_state" (
  "tg_user_id" INTEGER PRIMARY KEY,
  "homework_id" INTEGER NOT NULL,
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("homework_id") REFERENCES "group_homeworks" ("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "bot_logins" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-'||substr('89ab',1+(abs(random())%4),1)||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6)))),
  "token_hash" TEXT NOT NULL,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "expires_at" TEXT NOT NULL,
  "tg" TEXT,
  "confirmed_at" TEXT,
  "used_at" TEXT,
  UNIQUE ("token_hash")
);
-- KO'CHMAGAN CHECK (bot_logins): CHECK ((token_hash ~ '^[a-f0-9]{64}$'::text))
CREATE INDEX IF NOT EXISTS "bot_logins_created_idx" ON "bot_logins" (created_at);
CREATE INDEX IF NOT EXISTS "bot_logins_expires_idx" ON "bot_logins" (expires_at);

CREATE TABLE IF NOT EXISTS "bot_notices" (
  "key" TEXT PRIMARY KEY,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS "bot_starts" (
  "telegram_id" INTEGER PRIMARY KEY,
  "source" TEXT NOT NULL,
  "referrer" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("referrer") REFERENCES "profiles" ("id") ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS "bot_starts_referrer_idx" ON "bot_starts" (referrer) WHERE (referrer IS NOT NULL);

CREATE TABLE IF NOT EXISTS "broadcasts" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "created_by" TEXT,
  "segment" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "button_text" TEXT,
  "button_path" TEXT,
  "status" TEXT NOT NULL DEFAULT 'draft',
  "total" INTEGER NOT NULL DEFAULT 0,
  "sent" INTEGER NOT NULL DEFAULT 0,
  "failed" INTEGER NOT NULL DEFAULT 0,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "tested_at" TEXT,
  "started_at" TEXT,
  "finished_at" TEXT,
  "scheduled_at" TEXT,
  "photo_file_id" TEXT,
  "lock_until" TEXT,
  "deleted_count" INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY ("created_by") REFERENCES "profiles" ("id") ON DELETE SET NULL,
  CHECK (((length(body) >= 1) AND (length(body) <= 4000))),
  CHECK ((segment IN ('all', 'free', 'premium', 'inactive3', 'not_onboarded', 'no_diagnostic', 'doysesiz'))),
  CHECK ((status IN ('draft', 'tested', 'scheduled', 'sending', 'done', 'deleting', 'deleted')))
);
CREATE INDEX IF NOT EXISTS "broadcasts_created_idx" ON "broadcasts" (created_at DESC);

CREATE TABLE IF NOT EXISTS "broadcast_recipients" (
  "broadcast_id" INTEGER NOT NULL,
  "user_id" TEXT NOT NULL,
  "ok" INTEGER NOT NULL CHECK ("ok" IN (0,1)),
  "sent_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "message_id" INTEGER,
  "deleted" INTEGER NOT NULL DEFAULT 0 CHECK ("deleted" IN (0,1)),
  PRIMARY KEY ("broadcast_id", "user_id"),
  FOREIGN KEY ("broadcast_id") REFERENCES "broadcasts" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "broadcast_recipients_user_idx" ON "broadcast_recipients" (user_id);

CREATE TABLE IF NOT EXISTS "care_questions" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "group_id" INTEGER NOT NULL,
  "tg_user_id" INTEGER NOT NULL,
  "name" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "message_id" INTEGER,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "answered_at" TEXT,
  "user_id" TEXT,
  FOREIGN KEY ("group_id") REFERENCES "groups" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS "care_questions_group" ON "care_questions" (group_id, answered_at);
CREATE UNIQUE INDEX IF NOT EXISTS "care_questions_msg" ON "care_questions" (group_id, message_id);

CREATE TABLE IF NOT EXISTS "care_question_votes" (
  "question_id" INTEGER NOT NULL,
  "user_id" TEXT NOT NULL,
  PRIMARY KEY ("question_id", "user_id"),
  FOREIGN KEY ("question_id") REFERENCES "care_questions" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "care_reviews" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "group_id" INTEGER NOT NULL,
  "user_id" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "ref" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "draft" TEXT NOT NULL,
  "final" TEXT,
  "status" TEXT NOT NULL DEFAULT 'draft',
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "decided_at" TEXT,
  UNIQUE ("kind", "user_id", "ref"),
  FOREIGN KEY ("group_id") REFERENCES "groups" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE,
  CHECK ((kind IN ('yozma', 'hafta'))),
  CHECK ((status IN ('draft', 'sent', 'skipped')))
);
CREATE INDEX IF NOT EXISTS "care_reviews_group_status" ON "care_reviews" (group_id, status);

CREATE TABLE IF NOT EXISTS "channel_posts" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "chat" TEXT NOT NULL,
  "send_at" TEXT NOT NULL,
  "photo_file_id" TEXT,
  "text" TEXT NOT NULL,
  "buttons" TEXT NOT NULL DEFAULT '[]',
  "sent_at" TEXT,
  "error" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "photo_file_ids" TEXT,
  "poll" TEXT,
  "video_file_id" TEXT
);
-- KO'CHMAGAN CHECK (channel_posts): CHECK (((poll IS NULL) OR ((jsonb_typeof((poll -> 'options'::text)) = 'array'::text) AND ((jsonb_array_length((poll -> 'options'::text)) >= 2) AND (jsonb_array_length((poll -> 'options'::text)) <= 10)) AND ((((poll ->> 'correct'::text))::integer >= 0) AND (((poll ->> 'correct'::text))::integer <= (jsonb_array_length((poll -> 'options'::text)) - 1))) AND (length(text) <= 300))))

CREATE TABLE IF NOT EXISTS "client_logs" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "user_id" TEXT,
  "kind" TEXT NOT NULL,
  "url" TEXT,
  "ua" TEXT,
  "message" TEXT,
  "extra" TEXT
);
CREATE INDEX IF NOT EXISTS "client_logs_created_idx" ON "client_logs" (created_at DESC);
CREATE INDEX IF NOT EXISTS "client_logs_kind_created_idx" ON "client_logs" (kind, created_at DESC);

CREATE TABLE IF NOT EXISTS "coin_days" (
  "user_id" TEXT NOT NULL,
  "day" TEXT NOT NULL,
  "n" INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY ("user_id", "day"),
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "contests" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "title" TEXT NOT NULL,
  "template_id" INTEGER,
  "question_ids" TEXT,
  "starts_at" TEXT NOT NULL,
  "ends_at" TEXT NOT NULL,
  "is_premium" INTEGER NOT NULL DEFAULT 1 CHECK ("is_premium" IN (0,1)),
  "topic_id" INTEGER,
  "finalized" INTEGER NOT NULL DEFAULT 0 CHECK ("finalized" IN (0,1)),
  "duration_min" INTEGER,
  "shuffle_first" INTEGER,
  "shuffle_options" INTEGER NOT NULL DEFAULT 0 CHECK ("shuffle_options" IN (0,1)),
  "require_telegram" INTEGER NOT NULL DEFAULT 0 CHECK ("require_telegram" IN (0,1)),
  "results_posted_at" TEXT,
  "kind" TEXT,
  "announced_at" TEXT,
  "prize_awarded_at" TEXT,
  "interim_posted_at" TEXT,
  "cards_sent_at" TEXT,
  FOREIGN KEY ("template_id") REFERENCES "exam_templates" ("id"),
  FOREIGN KEY ("topic_id") REFERENCES "topics" ("id"),
  CHECK (((duration_min >= 1) AND (duration_min <= 600))),
  CHECK (((shuffle_first >= 2) AND (shuffle_first <= 500))),
  CHECK ((ends_at > starts_at))
);

CREATE TABLE IF NOT EXISTS "contest_entries" (
  "contest_id" INTEGER NOT NULL,
  "user_id" TEXT NOT NULL,
  "attempt_id" TEXT,
  "score" REAL,
  "rank" INTEGER,
  "correct" INTEGER,
  "duration_sec" INTEGER,
  "finished_at" TEXT,
  "prize_manual_at" TEXT,
  PRIMARY KEY ("contest_id", "user_id"),
  FOREIGN KEY ("attempt_id") REFERENCES "attempts" ("id") ON DELETE SET NULL,
  FOREIGN KEY ("contest_id") REFERENCES "contests" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "contest_entries_user_idx" ON "contest_entries" (user_id);

CREATE TABLE IF NOT EXISTS "daily_usage" (
  "user_id" TEXT NOT NULL,
  "day" TEXT NOT NULL,
  "questions" INTEGER NOT NULL DEFAULT 0,
  "mocks" INTEGER NOT NULL DEFAULT 0,
  "ai_calls" INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY ("user_id", "day"),
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "dars_reads" (
  "user_id" TEXT NOT NULL,
  "homework_id" INTEGER NOT NULL,
  "read_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY ("user_id", "homework_id"),
  FOREIGN KEY ("homework_id") REFERENCES "group_homeworks" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "day_quiz_items" (
  "day" TEXT NOT NULL,
  "idx" INTEGER NOT NULL,
  "question" TEXT NOT NULL,
  "options" TEXT NOT NULL,
  "correct" INTEGER NOT NULL,
  "explanation" TEXT,
  PRIMARY KEY ("day", "idx")
);

CREATE TABLE IF NOT EXISTS "doyse_premium_pending" (
  "telegram_id" INTEGER PRIMARY KEY,
  "plan" TEXT NOT NULL,
  "ends_at" TEXT NOT NULL,
  "ref" TEXT,
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS "duels" (
  "id" TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(4))||'-'||hex(randomblob(2))||'-4'||substr(hex(randomblob(2)),2)||'-'||substr('89ab',1+(abs(random())%4),1)||substr(hex(randomblob(2)),2)||'-'||hex(randomblob(6)))),
  "creator" TEXT NOT NULL,
  "opponent" TEXT,
  "question_ids" TEXT NOT NULL,
  "kind" TEXT NOT NULL DEFAULT 'friend',
  "c_attempt" TEXT,
  "o_attempt" TEXT,
  "c_correct" INTEGER,
  "c_ms" INTEGER,
  "o_correct" INTEGER,
  "o_ms" INTEGER,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "coin_paid" INTEGER NOT NULL DEFAULT 0 CHECK ("coin_paid" IN (0,1)),
  FOREIGN KEY ("c_attempt") REFERENCES "attempts" ("id") ON DELETE SET NULL,
  FOREIGN KEY ("creator") REFERENCES "profiles" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("o_attempt") REFERENCES "attempts" ("id") ON DELETE SET NULL,
  FOREIGN KEY ("opponent") REFERENCES "profiles" ("id") ON DELETE SET NULL,
  CHECK (((opponent IS NULL) OR (opponent <> creator))),
  CHECK ((kind IN ('friend', 'rand')))
);
CREATE INDEX IF NOT EXISTS "duels_c_attempt" ON "duels" (c_attempt) WHERE (c_attempt IS NOT NULL);
CREATE INDEX IF NOT EXISTS "duels_creator" ON "duels" (creator, created_at DESC);
CREATE INDEX IF NOT EXISTS "duels_o_attempt" ON "duels" (o_attempt) WHERE (o_attempt IS NOT NULL);
CREATE INDEX IF NOT EXISTS "duels_open_rand" ON "duels" (created_at) WHERE ((kind = 'rand') AND (opponent IS NULL));
CREATE INDEX IF NOT EXISTS "duels_opponent" ON "duels" (opponent, created_at DESC);

CREATE TABLE IF NOT EXISTS "friend_codes" (
  "user_id" TEXT PRIMARY KEY,
  "code" TEXT NOT NULL,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE ("code"),
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE
);
-- KO'CHMAGAN CHECK (friend_codes): CHECK ((code ~ '^[a-z0-9]{8}$'::text))

CREATE TABLE IF NOT EXISTS "friendships" (
  "a" TEXT NOT NULL,
  "b" TEXT NOT NULL,
  "pair" INTEGER NOT NULL DEFAULT 0 CHECK ("pair" IN (0,1)),
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY ("a", "b"),
  FOREIGN KEY ("a") REFERENCES "profiles" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("b") REFERENCES "profiles" ("id") ON DELETE CASCADE,
  CHECK ((a < b))
);
CREATE INDEX IF NOT EXISTS "friendships_b" ON "friendships" (b);

CREATE TABLE IF NOT EXISTS "giper_results" (
  "variant" TEXT NOT NULL,
  "tg_user_id" INTEGER NOT NULL,
  "name" TEXT,
  "username" TEXT,
  "correct" INTEGER NOT NULL,
  "closed" INTEGER NOT NULL,
  "open" INTEGER NOT NULL,
  "answered" INTEGER NOT NULL,
  "late" INTEGER NOT NULL DEFAULT 0 CHECK ("late" IN (0,1)),
  "answers" TEXT NOT NULL DEFAULT '{}',
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY ("variant", "tg_user_id")
);

CREATE TABLE IF NOT EXISTS "group_courses" (
  "group_id" INTEGER PRIMARY KEY,
  "plan_id" INTEGER NOT NULL,
  "shift_days" INTEGER NOT NULL DEFAULT 0,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("group_id") REFERENCES "groups" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("plan_id") REFERENCES "course_plans" ("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "group_members" (
  "group_id" INTEGER NOT NULL,
  "user_id" TEXT NOT NULL,
  "joined_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "premium_granted_at" TEXT,
  "paid_until" TEXT,
  "expiry_notified_at" TEXT,
  "notice_key" TEXT,
  "red_at" TEXT,
  "ext_requested_at" TEXT,
  PRIMARY KEY ("group_id", "user_id"),
  FOREIGN KEY ("group_id") REFERENCES "groups" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "group_members_user_idx" ON "group_members" (user_id);

CREATE TABLE IF NOT EXISTS "group_posts" (
  "group_id" INTEGER NOT NULL,
  "day" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "message_id" INTEGER,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY ("group_id", "day", "kind"),
  FOREIGN KEY ("group_id") REFERENCES "groups" ("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "group_quizzes" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "chat_id" INTEGER NOT NULL,
  "title" TEXT NOT NULL,
  "total" INTEGER NOT NULL DEFAULT 0,
  "status" TEXT NOT NULL DEFAULT 'running',
  "started_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "ended_at" TEXT,
  "group_id" INTEGER,
  "day" TEXT,
  "next_idx" INTEGER NOT NULL DEFAULT 0,
  "next_at" TEXT,
  "lock_until" TEXT,
  FOREIGN KEY ("group_id") REFERENCES "groups" ("id") ON DELETE SET NULL,
  CHECK ((status IN ('running', 'done')))
);
CREATE INDEX IF NOT EXISTS "group_quizzes_chat_running" ON "group_quizzes" (chat_id) WHERE (status = 'running');
CREATE UNIQUE INDEX IF NOT EXISTS "group_quizzes_group_day" ON "group_quizzes" (group_id, day) WHERE ((group_id IS NOT NULL) AND (day IS NOT NULL));

CREATE TABLE IF NOT EXISTS "group_quiz_polls" (
  "poll_id" TEXT PRIMARY KEY,
  "quiz_id" INTEGER NOT NULL,
  "idx" INTEGER NOT NULL,
  "correct" INTEGER NOT NULL,
  "message_id" INTEGER,
  "question" TEXT,
  "options" TEXT,
  "explanation" TEXT,
  FOREIGN KEY ("quiz_id") REFERENCES "group_quizzes" ("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "group_quiz_polls_quiz" ON "group_quiz_polls" (quiz_id);

CREATE TABLE IF NOT EXISTS "group_quiz_answers" (
  "poll_id" TEXT NOT NULL,
  "tg_user_id" INTEGER NOT NULL,
  "name" TEXT NOT NULL DEFAULT '',
  "username" TEXT,
  "option" INTEGER NOT NULL,
  "is_correct" INTEGER NOT NULL CHECK ("is_correct" IN (0,1)),
  "answered_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY ("poll_id", "tg_user_id"),
  FOREIGN KEY ("poll_id") REFERENCES "group_quiz_polls" ("poll_id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "plans" (
  "code" TEXT PRIMARY KEY,
  "title" TEXT NOT NULL,
  "months" INTEGER NOT NULL,
  "price_uzs" INTEGER NOT NULL,
  "is_active" INTEGER NOT NULL DEFAULT 1 CHECK ("is_active" IN (0,1)),
  "sort" INTEGER NOT NULL DEFAULT 0,
  "offer_until" TEXT,
  "offer_contest" INTEGER,
  "offer_group" INTEGER,
  "ends_on" TEXT,
  "list_price_uzs" INTEGER,
  "sale_until" TEXT,
  "offer_trial" INTEGER NOT NULL DEFAULT 0 CHECK ("offer_trial" IN (0,1)),
  FOREIGN KEY ("offer_contest") REFERENCES "contests" ("id") ON DELETE SET NULL,
  FOREIGN KEY ("offer_group") REFERENCES "groups" ("id") ON DELETE SET NULL,
  CHECK (((list_price_uzs IS NULL) OR (list_price_uzs > 0))),
  CHECK (((months >= 1) AND (months <= 24))),
  CHECK ((price_uzs > 0))
);

CREATE TABLE IF NOT EXISTS "payments" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "user_id" TEXT NOT NULL,
  "provider" TEXT NOT NULL CHECK ("provider" IN ('manual','click','payme','uzum','stars')),
  "amount_uzs" INTEGER NOT NULL,
  "months" INTEGER NOT NULL DEFAULT 1,
  "status" TEXT NOT NULL DEFAULT 'pending' CHECK ("status" IN ('pending','paid','rejected','refunded')),
  "external_id" TEXT,
  "receipt_path" TEXT,
  "reviewed_by" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "paid_at" TEXT,
  "plan_code" TEXT,
  "reject_reason" TEXT,
  "receipt_sha256" TEXT,
  "fake" INTEGER NOT NULL DEFAULT 0 CHECK ("fake" IN (0,1)),
  "group_request_id" INTEGER,
  "promo_code" TEXT,
  "credit_uzs" INTEGER,
  UNIQUE ("provider", "external_id"),
  FOREIGN KEY ("group_request_id") REFERENCES "group_requests" ("id") ON DELETE SET NULL,
  FOREIGN KEY ("plan_code") REFERENCES "plans" ("code"),
  FOREIGN KEY ("reviewed_by") REFERENCES "profiles" ("id"),
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE,
  CHECK ((amount_uzs > 0))
);
CREATE INDEX IF NOT EXISTS "payments_group_request_idx" ON "payments" (group_request_id) WHERE (group_request_id IS NOT NULL);
CREATE UNIQUE INDEX IF NOT EXISTS "payments_one_pending" ON "payments" (user_id) WHERE ((status = 'pending') AND (provider = 'manual'));
CREATE UNIQUE INDEX IF NOT EXISTS "payments_receipt_unique" ON "payments" (receipt_sha256) WHERE ((receipt_sha256 IS NOT NULL) AND (status IN ('pending', 'paid')));
CREATE INDEX IF NOT EXISTS "payments_user_created" ON "payments" (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS "group_requests" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "user_id" TEXT NOT NULL,
  "group_id" INTEGER NOT NULL,
  "full_name" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "payment_id" INTEGER,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "decided_at" TEXT,
  "option_code" TEXT NOT NULL DEFAULT 'oy',
  "tg_invite" TEXT,
  FOREIGN KEY ("group_id") REFERENCES "groups" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("payment_id") REFERENCES "payments" ("id") ON DELETE SET NULL,
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE,
  CHECK (((length(full_name) >= 2) AND (length(full_name) <= 120))),
  CHECK (((length(phone) >= 7) AND (length(phone) <= 20))),
  CHECK ((status IN ('pending', 'joined', 'rejected')))
);
CREATE INDEX IF NOT EXISTS "group_requests_group_idx" ON "group_requests" (group_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS "group_requests_user_idx" ON "group_requests" (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS "homework_answers" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "homework_id" INTEGER NOT NULL,
  "tg_user_id" INTEGER,
  "name" TEXT NOT NULL DEFAULT '',
  "username" TEXT,
  "body" TEXT NOT NULL,
  "late" INTEGER NOT NULL DEFAULT 0 CHECK ("late" IN (0,1)),
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "user_id" TEXT,
  "question_no" INTEGER,
  FOREIGN KEY ("homework_id") REFERENCES "group_homeworks" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE,
  CHECK (((length(body) >= 1) AND (length(body) <= 4096)))
);
CREATE UNIQUE INDEX IF NOT EXISTS "homework_answers_app" ON "homework_answers" (homework_id, user_id, question_no) WHERE ((user_id IS NOT NULL) AND (question_no IS NOT NULL));
CREATE INDEX IF NOT EXISTS "homework_answers_hw" ON "homework_answers" (homework_id, tg_user_id);

CREATE TABLE IF NOT EXISTS "league_groups" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "week_start" TEXT NOT NULL,
  "tier" INTEGER NOT NULL,
  "size" INTEGER NOT NULL DEFAULT 0,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (((tier >= 0) AND (tier <= 3)))
);
CREATE INDEX IF NOT EXISTS "league_groups_open_idx" ON "league_groups" (week_start, tier, size);

CREATE TABLE IF NOT EXISTS "league_members" (
  "week_start" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "group_id" INTEGER NOT NULL,
  "tier" INTEGER NOT NULL,
  "final_rank" INTEGER,
  "final_score" INTEGER,
  "moved" INTEGER,
  "joined_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY ("week_start", "user_id"),
  FOREIGN KEY ("group_id") REFERENCES "league_groups" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS "league_members_group_idx" ON "league_members" (group_id);

CREATE TABLE IF NOT EXISTS "league_players" (
  "user_id" TEXT PRIMARY KEY,
  "tier" INTEGER NOT NULL DEFAULT 0,
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE,
  CHECK (((tier >= 0) AND (tier <= 3)))
);

CREATE TABLE IF NOT EXISTS "league_rollovers" (
  "week_start" TEXT PRIMARY KEY,
  "done_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS "materials" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "topic_id" INTEGER,
  "kind" TEXT NOT NULL CHECK ("kind" IN ('summary','video','flashcards','infographic')),
  "title" TEXT NOT NULL,
  "body" TEXT,
  "url" TEXT,
  "is_premium" INTEGER NOT NULL DEFAULT 0 CHECK ("is_premium" IN (0,1)),
  "status" TEXT NOT NULL DEFAULT 'draft' CHECK ("status" IN ('draft','review','published','archived')),
  "sort" INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY ("topic_id") REFERENCES "topics" ("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "nurture_sends" (
  "user_id" TEXT NOT NULL,
  "step" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'sent',
  "sent_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY ("user_id", "step"),
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE,
  CHECK ((status IN ('sent', 'skipped')))
);

CREATE TABLE IF NOT EXISTS "ops_alerts" (
  "key" TEXT PRIMARY KEY,
  "last_sent_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "suppressed" INTEGER NOT NULL DEFAULT 0,
  "detail" TEXT,
  CHECK (((length(key) >= 1) AND (length(key) <= 200)))
);

CREATE TABLE IF NOT EXISTS "ops_failures" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "job" TEXT NOT NULL,
  "error" TEXT,
  CHECK (((length(job) >= 1) AND (length(job) <= 80)))
);
CREATE INDEX IF NOT EXISTS "ops_failures_created_idx" ON "ops_failures" (created_at DESC);

CREATE TABLE IF NOT EXISTS "payme_orders" (
  "code" TEXT PRIMARY KEY,
  "user_id" TEXT NOT NULL,
  "plan_code" TEXT,
  "months" INTEGER,
  "amount_uzs" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'new',
  "payment_id" INTEGER,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "kind" TEXT NOT NULL DEFAULT 'plan',
  "group_id" INTEGER,
  "option_code" TEXT,
  "credit_uzs" INTEGER NOT NULL DEFAULT 0,
  "promo_code" TEXT,
  "welcomed_at" TEXT,
  "book_code" TEXT,
  "book_variant" TEXT,
  "ship_info" TEXT,
  "notified_at" TEXT,
  FOREIGN KEY ("group_id") REFERENCES "groups" ("id") ON DELETE SET NULL,
  FOREIGN KEY ("payment_id") REFERENCES "payments" ("id") ON DELETE SET NULL,
  FOREIGN KEY ("plan_code") REFERENCES "plans" ("code"),
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE,
  CHECK ((amount_uzs > 0)),
  CHECK ((book_code IN ('qt', 'dha', 'ikki'))),
  CHECK ((book_variant IN ('rangli', 'oddiy', 'pdf'))),
  CHECK ((kind IN ('plan', 'group', 'book'))),
  CHECK ((((kind = 'plan') AND (plan_code IS NOT NULL) AND (months IS NOT NULL)) OR ((kind = 'group') AND (group_id IS NOT NULL) AND (option_code IS NOT NULL) AND (months IS NOT NULL)) OR ((kind = 'book') AND (book_code IS NOT NULL) AND (book_variant IS NOT NULL)))),
  CHECK ((months > 0)),
  CHECK ((status IN ('new', 'paid', 'cancelled', 'refunded')))
);
-- KO'CHMAGAN CHECK (payme_orders): CHECK ((code ~ '^A[A-Z0-9]{9}$'::text))
CREATE INDEX IF NOT EXISTS "payme_orders_user_idx" ON "payme_orders" (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS "payme_transactions" (
  "id" TEXT PRIMARY KEY,
  "order_code" TEXT NOT NULL,
  "amount" INTEGER NOT NULL,
  "state" INTEGER NOT NULL,
  "reason" INTEGER,
  "payme_time" INTEGER NOT NULL,
  "create_time" INTEGER NOT NULL,
  "perform_time" INTEGER NOT NULL DEFAULT 0,
  "cancel_time" INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY ("order_code") REFERENCES "payme_orders" ("code") ON DELETE CASCADE,
  CHECK ((state IN (1, 2, -1, -2)))
);
CREATE UNIQUE INDEX IF NOT EXISTS "payme_tx_one_active" ON "payme_transactions" (order_code) WHERE (state = 1);
CREATE INDEX IF NOT EXISTS "payme_tx_order_idx" ON "payme_transactions" (order_code);
CREATE INDEX IF NOT EXISTS "payme_tx_time_idx" ON "payme_transactions" (payme_time);

CREATE TABLE IF NOT EXISTS "promo_codes" (
  "code" TEXT PRIMARY KEY,
  "days" INTEGER,
  "max_uses" INTEGER,
  "used" INTEGER NOT NULL DEFAULT 0,
  "expires_at" TEXT,
  "active" INTEGER NOT NULL DEFAULT 1 CHECK ("active" IN (0,1)),
  "note" TEXT,
  "created_by" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "kind" TEXT NOT NULL DEFAULT 'days',
  "pct" INTEGER,
  "scope" TEXT NOT NULL DEFAULT 'all',
  FOREIGN KEY ("created_by") REFERENCES "profiles" ("id") ON DELETE SET NULL,
  CHECK ((kind IN ('days', 'discount'))),
  CHECK (((max_uses IS NULL) OR (max_uses > 0))),
  CHECK (((pct IS NULL) OR ((pct >= 1) AND (pct <= 90)))),
  CHECK ((scope IN ('all', 'premium', 'dars'))),
  CHECK ((((kind = 'days') AND ((days >= 1) AND (days <= 365))) OR ((kind = 'discount') AND (pct IS NOT NULL))))
);
-- KO'CHMAGAN CHECK (promo_codes): CHECK ((code ~ '^[A-Z0-9_-]{3,32}$'::text))

CREATE TABLE IF NOT EXISTS "promo_redemptions" (
  "code" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY ("code", "user_id"),
  FOREIGN KEY ("code") REFERENCES "promo_codes" ("code") ON DELETE CASCADE,
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "rate_buckets" (
  "key" TEXT NOT NULL,
  "bucket" TEXT NOT NULL,
  "n" INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY ("key", "bucket")
);

CREATE TABLE IF NOT EXISTS "referral_milestones" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "user_id" TEXT NOT NULL,
  "level" INTEGER NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'review',
  "note" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "decided_at" TEXT,
  "decided_by" TEXT,
  UNIQUE ("user_id", "level"),
  FOREIGN KEY ("decided_by") REFERENCES "profiles" ("id") ON DELETE SET NULL,
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE,
  CHECK ((level IN (5, 10))),
  CHECK ((status IN ('review', 'approved', 'sent', 'rejected')))
);

CREATE TABLE IF NOT EXISTS "referral_rewards" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "referrer" TEXT NOT NULL,
  "referee" TEXT NOT NULL,
  "kind" TEXT NOT NULL,
  "payment_id" INTEGER,
  "days" INTEGER NOT NULL DEFAULT 0,
  "amount_uzs" INTEGER NOT NULL DEFAULT 0,
  "status" TEXT NOT NULL DEFAULT 'credited',
  "notified_at" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY ("payment_id") REFERENCES "payments" ("id") ON DELETE SET NULL,
  FOREIGN KEY ("referee") REFERENCES "profiles" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("referrer") REFERENCES "profiles" ("id") ON DELETE CASCADE,
  CHECK ((amount_uzs >= 0)),
  CHECK ((days >= 0)),
  CHECK ((kind IN ('mock', 'paid', 'commission'))),
  CHECK ((status IN ('credited', 'accrued', 'paid_out', 'void')))
);
CREATE UNIQUE INDEX IF NOT EXISTS "referral_rewards_once" ON "referral_rewards" (referee, kind) WHERE (kind IN ('mock', 'paid'));
CREATE UNIQUE INDEX IF NOT EXISTS "referral_rewards_payment" ON "referral_rewards" (payment_id, kind) WHERE (kind = 'commission');
CREATE INDEX IF NOT EXISTS "referral_rewards_referrer_idx" ON "referral_rewards" (referrer, created_at DESC);

CREATE TABLE IF NOT EXISTS "reports" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "question_id" INTEGER NOT NULL,
  "user_id" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'open' CHECK ("status" IN ('open','accepted','rejected')),
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "rewarded" INTEGER NOT NULL DEFAULT 0 CHECK ("rewarded" IN (0,1)),
  FOREIGN KEY ("question_id") REFERENCES "questions" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE,
  CHECK (((length(message) >= 3) AND (length(message) <= 1000)))
);
CREATE INDEX IF NOT EXISTS "reports_question_idx" ON "reports" (question_id);

CREATE TABLE IF NOT EXISTS "review_queue" (
  "user_id" TEXT NOT NULL,
  "question_id" INTEGER NOT NULL,
  "box" INTEGER NOT NULL DEFAULT 1,
  "due_on" TEXT NOT NULL,
  "lapses" INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY ("user_id", "question_id"),
  FOREIGN KEY ("question_id") REFERENCES "questions" ("id") ON DELETE CASCADE,
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE,
  CHECK (((box >= 1) AND (box <= 5)))
);
CREATE INDEX IF NOT EXISTS "review_due_idx" ON "review_queue" (user_id, due_on);

CREATE TABLE IF NOT EXISTS "subscriptions" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "user_id" TEXT NOT NULL,
  "plan" TEXT NOT NULL DEFAULT 'premium',
  "starts_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "ends_at" TEXT NOT NULL,
  "source" TEXT NOT NULL DEFAULT 'payment',
  "payment_id" INTEGER,
  FOREIGN KEY ("payment_id") REFERENCES "payments" ("id") ON DELETE SET NULL,
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "subscriptions_doyse_user" ON "subscriptions" (user_id) WHERE (source = 'doyse');
CREATE INDEX IF NOT EXISTS "subscriptions_payment_idx" ON "subscriptions" (payment_id) WHERE (payment_id IS NOT NULL);
CREATE INDEX IF NOT EXISTS "subscriptions_user_idx" ON "subscriptions" (user_id, ends_at DESC);

CREATE TABLE IF NOT EXISTS "support_leads" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "user_id" TEXT,
  "telegram_id" INTEGER,
  "channel" TEXT NOT NULL,
  "name" TEXT NOT NULL DEFAULT '',
  "question" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "temp" TEXT NOT NULL,
  "reason" TEXT NOT NULL DEFAULT '',
  "draft" TEXT NOT NULL,
  "cta" TEXT NOT NULL DEFAULT 'none',
  "status" TEXT NOT NULL DEFAULT 'pending',
  "sent_text" TEXT,
  "decided_by" TEXT,
  "decided_at" TEXT,
  "kind" TEXT NOT NULL DEFAULT 'support',
  FOREIGN KEY ("decided_by") REFERENCES "profiles" ("id") ON DELETE SET NULL,
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE SET NULL,
  CHECK ((channel IN ('bot', 'app'))),
  CHECK (((telegram_id IS NOT NULL) OR (user_id IS NOT NULL))),
  CHECK (((status = 'pending') = (decided_at IS NULL))),
  CHECK ((cta IN ('none', 'premium', 'dars'))),
  CHECK (((length(draft) >= 1) AND (length(draft) <= 1200))),
  CHECK ((kind IN ('support', 'reengage3', 'reengage7'))),
  CHECK ((length(name) <= 200)),
  CHECK (((length(question) >= 1) AND (length(question) <= 3000))),
  CHECK ((length(reason) <= 200)),
  CHECK ((length(sent_text) <= 3500)),
  CHECK ((status IN ('pending', 'sent', 'edited', 'rejected'))),
  CHECK (((length(summary) >= 1) AND (length(summary) <= 300))),
  CHECK ((temp IN ('hot', 'warm', 'cold')))
);
CREATE INDEX IF NOT EXISTS "support_leads_created_idx" ON "support_leads" (created_at DESC);
CREATE INDEX IF NOT EXISTS "support_leads_kind_idx" ON "support_leads" (kind, status, created_at DESC);
CREATE INDEX IF NOT EXISTS "support_leads_pending_idx" ON "support_leads" (created_at DESC) WHERE (status = 'pending');

CREATE TABLE IF NOT EXISTS "support_messages" (
  "id" INTEGER PRIMARY KEY AUTOINCREMENT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "user_id" TEXT,
  "telegram_id" INTEGER,
  "channel" TEXT NOT NULL,
  "role" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "handoff" INTEGER NOT NULL DEFAULT 0 CHECK ("handoff" IN (0,1)),
  "operator_id" TEXT,
  FOREIGN KEY ("operator_id") REFERENCES "profiles" ("id") ON DELETE SET NULL,
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE SET NULL,
  CHECK (((length(body) >= 1) AND (length(body) <= 4000))),
  CHECK ((channel IN ('bot', 'app'))),
  CHECK ((role IN ('user', 'ai', 'operator', 'system')))
);
CREATE INDEX IF NOT EXISTS "support_messages_created_idx" ON "support_messages" (created_at DESC);
CREATE INDEX IF NOT EXISTS "support_messages_tg_idx" ON "support_messages" (telegram_id, created_at DESC) WHERE (telegram_id IS NOT NULL);
CREATE INDEX IF NOT EXISTS "support_messages_user_idx" ON "support_messages" (user_id, created_at DESC) WHERE (user_id IS NOT NULL);

CREATE TABLE IF NOT EXISTS "support_quota" (
  "key" TEXT NOT NULL,
  "day" TEXT NOT NULL,
  "count" INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY ("key", "day"),
  CHECK (((length(key) >= 1) AND (length(key) <= 200)))
);

CREATE TABLE IF NOT EXISTS "support_relay" (
  "admin_chat_id" INTEGER NOT NULL,
  "admin_message_id" INTEGER NOT NULL,
  "telegram_id" INTEGER,
  "user_id" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY ("admin_chat_id", "admin_message_id"),
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE,
  CHECK (((telegram_id IS NOT NULL) OR (user_id IS NOT NULL)))
);
CREATE INDEX IF NOT EXISTS "support_relay_created_idx" ON "support_relay" (created_at);

CREATE TABLE IF NOT EXISTS "support_sessions" (
  "telegram_id" INTEGER PRIMARY KEY,
  "mode" TEXT NOT NULL,
  "until" TEXT NOT NULL,
  CHECK ((mode IN ('ai', 'op')))
);

CREATE TABLE IF NOT EXISTS "tg_group_members" (
  "chat_id" INTEGER NOT NULL,
  "tg_user_id" INTEGER NOT NULL,
  "name" TEXT NOT NULL DEFAULT '',
  "username" TEXT,
  "status" TEXT NOT NULL DEFAULT 'member',
  "source" TEXT,
  "first_seen" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "last_seen" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  "left_at" TEXT,
  "invited_at" TEXT,
  "invite_name" TEXT,
  "gift_sent_at" TEXT,
  PRIMARY KEY ("chat_id", "tg_user_id"),
  CHECK ((status IN ('member', 'admin', 'left', 'kicked')))
);
CREATE INDEX IF NOT EXISTS "tg_group_members_user" ON "tg_group_members" (tg_user_id);

CREATE TABLE IF NOT EXISTS "topic_skill" (
  "user_id" TEXT NOT NULL,
  "unit" TEXT NOT NULL,
  "level" INTEGER NOT NULL DEFAULT 2,
  "streak" INTEGER NOT NULL DEFAULT 0,
  "answered" INTEGER NOT NULL DEFAULT 0,
  "correct" INTEGER NOT NULL DEFAULT 0,
  "updated_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY ("user_id", "unit"),
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE,
  CHECK (((level >= 1) AND (level <= 3)))
);

CREATE TABLE IF NOT EXISTS "user_badges" (
  "user_id" TEXT NOT NULL,
  "badge_code" TEXT NOT NULL,
  "earned_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY ("user_id", "badge_code"),
  FOREIGN KEY ("badge_code") REFERENCES "badges" ("code") ON DELETE CASCADE,
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "variant_unlocks" (
  "user_id" TEXT NOT NULL,
  "number" INTEGER NOT NULL,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY ("user_id", "number"),
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "weekly_reports" (
  "user_id" TEXT NOT NULL,
  "week_start" TEXT NOT NULL,
  "data" TEXT NOT NULL,
  "sent_at" TEXT,
  "created_at" TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY ("user_id", "week_start"),
  FOREIGN KEY ("user_id") REFERENCES "profiles" ("id") ON DELETE CASCADE
);
