BEGIN;
ALTER TABLE "users" ADD COLUMN "session_version" INTEGER NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX "users_email_lower_unique"
    ON "users" (lower("username")) WHERE strpos("username", '@') > 0;
COMMIT;
