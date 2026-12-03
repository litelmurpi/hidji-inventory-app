CREATE TABLE "cash_withdrawals" (
    "id" UUID NOT NULL,
    "actor_id" UUID NOT NULL,
    "client_request_id" UUID NOT NULL,
    "amount" INTEGER NOT NULL CHECK ("amount" > 0),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "cash_withdrawals_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "cash_withdrawals_actor_id_fkey" FOREIGN KEY ("actor_id")
        REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "cash_withdrawals_actor_id_client_request_id_key"
    ON "cash_withdrawals"("actor_id", "client_request_id");
CREATE INDEX "cash_withdrawals_created_at_id_idx" ON "cash_withdrawals"("created_at", "id");
