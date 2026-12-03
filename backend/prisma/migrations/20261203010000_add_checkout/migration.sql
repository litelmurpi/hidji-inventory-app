-- CreateEnum
CREATE TYPE "SaleStatus" AS ENUM ('pending', 'succeeded', 'failed', 'timeout');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('cash', 'qr');

-- AlterTable
ALTER TABLE "stock_mutations" ADD COLUMN     "sale_id" UUID;

-- CreateTable
CREATE TABLE "sales" (
    "id" UUID NOT NULL,
    "actor_id" UUID NOT NULL,
    "client_request_id" UUID NOT NULL,
    "request_fingerprint" TEXT NOT NULL,
    "status" "SaleStatus" NOT NULL DEFAULT 'pending',
    "reason" TEXT,
    "payment_method" "PaymentMethod" NOT NULL,
    "total" INTEGER NOT NULL,
    "cash_received" INTEGER,
    "change" INTEGER,
    "items" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "confirmed_at" TIMESTAMPTZ(3),
    "confirmed_after_timeout" BOOLEAN NOT NULL DEFAULT false,
    "review_required" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "sales_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sale_ingredients" (
    "sale_id" UUID NOT NULL,
    "material_id" TEXT NOT NULL,
    "quantity" DECIMAL(18,4) NOT NULL,

    CONSTRAINT "sale_ingredients_pkey" PRIMARY KEY ("sale_id","material_id")
);

-- CreateIndex
CREATE INDEX "sales_status_expires_at_idx" ON "sales"("status", "expires_at");

-- CreateIndex
CREATE INDEX "sales_created_at_id_idx" ON "sales"("created_at", "id");

-- CreateIndex
CREATE UNIQUE INDEX "sales_actor_id_client_request_id_key" ON "sales"("actor_id", "client_request_id");

-- CreateIndex
CREATE INDEX "sale_ingredients_material_id_idx" ON "sale_ingredients"("material_id");

-- CreateIndex
CREATE INDEX "stock_mutations_sale_id_idx" ON "stock_mutations"("sale_id");

-- AddForeignKey
ALTER TABLE "stock_mutations" ADD CONSTRAINT "stock_mutations_sale_id_fkey" FOREIGN KEY ("sale_id") REFERENCES "sales"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales" ADD CONSTRAINT "sales_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sale_ingredients" ADD CONSTRAINT "sale_ingredients_sale_id_fkey" FOREIGN KEY ("sale_id") REFERENCES "sales"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sale_ingredients" ADD CONSTRAINT "sale_ingredients_material_id_fkey" FOREIGN KEY ("material_id") REFERENCES "materials"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
