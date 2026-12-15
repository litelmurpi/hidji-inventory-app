CREATE TABLE "stock_receipts" (
    "actor_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    "request_id" UUID NOT NULL,
    "items" JSONB NOT NULL,
    "result" JSONB NOT NULL,
    PRIMARY KEY ("actor_id", "request_id")
);
