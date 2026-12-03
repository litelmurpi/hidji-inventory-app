import { readFile } from 'node:fs/promises';
import { PrismaClient } from '@prisma/client';

const catalog = JSON.parse(await readFile(new URL('./catalog.v5.json', import.meta.url), 'utf8'));
const db = new PrismaClient();

try {
  const inserted = await db.$transaction(async (tx) => {
    let count = 0;
    for (const { variants, ...menu } of catalog) {
      const result = await tx.menu.createMany({ data: [menu], skipDuplicates: true });
      if (!result.count) continue;
      for (const { recipe, ...variant } of variants) {
        await tx.menuVariant.create({
          data: { ...variant, menuId: menu.id, recipe: { create: recipe } },
        });
      }
      count++;
    }
    return count;
  }, { timeout: 60_000 });
  console.log(`${inserted} menu draft v5 ditambahkan.`);
} finally {
  await db.$disconnect();
}
