import { readFile } from 'node:fs/promises';
import { PrismaClient } from '@prisma/client';

const materials = JSON.parse(await readFile(new URL('./materials.dummy.json', import.meta.url), 'utf8'));
const prisma = new PrismaClient();

try {
  const result = await prisma.material.createMany({ data: materials, skipDuplicates: true });
  console.log(`${result.count} bahan simulasi ditambahkan. Bahan yang sudah ada dilewati.`);
} finally {
  await prisma.$disconnect();
}
