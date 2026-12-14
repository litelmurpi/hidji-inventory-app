CREATE TYPE "AccountStatus" AS ENUM ('pending', 'approved', 'rejected');

ALTER TABLE "users"
    ADD COLUMN "status" "AccountStatus" NOT NULL DEFAULT 'approved',
    ADD COLUMN "reviewed_at" TIMESTAMPTZ(3),
    ADD COLUMN "reviewed_by_id" UUID,
    ADD CONSTRAINT "users_reviewed_by_id_fkey"
        FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "users" ALTER COLUMN "status" SET DEFAULT 'pending';
