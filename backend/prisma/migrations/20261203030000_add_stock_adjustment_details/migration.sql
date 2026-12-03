ALTER TABLE "stock_mutations"
    ADD COLUMN "stock_before" DECIMAL(18,4),
    ADD COLUMN "reason" TEXT,
    ADD CONSTRAINT "stock_mutations_adjustment_details_check"
        CHECK ("type" <> 'adjustment' OR (
            "stock_before" IS NOT NULL AND "stock_before" >= 0 AND "stock_after" >= 0
            AND "reason" IS NOT NULL AND length(btrim("reason")) > 0
            AND "stock_after" = "stock_before" + "quantity"
        ));
