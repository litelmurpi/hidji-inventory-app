CREATE TABLE "menus" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE "menu_variants" (
    "menu_id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "price" INTEGER NOT NULL CHECK ("price" > 0),
    "active" BOOLEAN NOT NULL DEFAULT true,
    "recipe_verified" BOOLEAN NOT NULL DEFAULT false,
    PRIMARY KEY ("menu_id", "code"),
    FOREIGN KEY ("menu_id") REFERENCES "menus"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "recipe_items" (
    "menu_id" TEXT NOT NULL,
    "variant_code" TEXT NOT NULL,
    "material_id" TEXT NOT NULL,
    "quantity" DECIMAL(18,4) NOT NULL CHECK ("quantity" > 0),
    PRIMARY KEY ("menu_id", "variant_code", "material_id"),
    FOREIGN KEY ("menu_id", "variant_code") REFERENCES "menu_variants"("menu_id", "code") ON DELETE RESTRICT ON UPDATE CASCADE,
    FOREIGN KEY ("material_id") REFERENCES "materials"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "recipe_items_material_id_idx" ON "recipe_items"("material_id");
