ALTER TABLE "materials"
    ADD COLUMN "pack_size" DECIMAL(18,4),
    ADD COLUMN "supplier_id" TEXT;

CREATE TABLE "stock_mutations" (
    "id" UUID NOT NULL,
    "actor_id" UUID NOT NULL,
    "client_request_id" UUID NOT NULL,
    "material_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "quantity" DECIMAL(18,4) NOT NULL,
    "stock_after" DECIMAL(18,4) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "stock_mutations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "stock_mutations_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "stock_mutations_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "materials"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "stock_mutations_actor_id_client_request_id_key" ON "stock_mutations"("actor_id", "client_request_id");
CREATE INDEX "stock_mutations_created_at_id_idx" ON "stock_mutations"("created_at", "id");
