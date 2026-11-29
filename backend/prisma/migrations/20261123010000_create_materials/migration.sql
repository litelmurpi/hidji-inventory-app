CREATE TABLE "materials" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "current_stock" DECIMAL(18,4) NOT NULL,
    "minimum_stock" DECIMAL(18,4) NOT NULL,
    CONSTRAINT "materials_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "materials_current_stock_nonnegative" CHECK ("current_stock" >= 0),
    CONSTRAINT "materials_minimum_stock_nonnegative" CHECK ("minimum_stock" >= 0)
);
