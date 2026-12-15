import { schemas, variantUpdate, validationError } from './request-validation.js';

const details = { variants: { include: { recipe: { orderBy: { materialId: 'asc' } } }, orderBy: { code: 'asc' } } };

function variantData(variant, includeRecipe) {
  const result = {
    code: variant.code, label: variant.label, price: variant.price, active: variant.active,
    bom_status: !variant.recipe.length ? 'incomplete' : variant.recipeVerified ? 'verified' : 'draft',
  };
  if (includeRecipe) {
    result.recipe = variant.recipe.map(({ materialId, quantity }) => ({
      material_id: materialId, quantity: Number(quantity),
    }));
  }
  return result;
}

function menuData(menu, includeRecipe) {
  return {
    id: menu.id, name: menu.name, category: menu.category, active: menu.active,
    variants: menu.variants.filter((variant) => includeRecipe || variant.active)
      .map((variant) => variantData(variant, includeRecipe)),
  };
}

export function registerMenuRoutes(app, { db, requireGM, requireReader, json, sendError }) {
  const path = '/api/v1/menus';
  const invalid = (res) => sendError(res, 422, 'VALIDATION_ERROR', 'Data menu, varian, atau resep tidak valid.');

  function variantFields(body, isNew) {
    const { code, label, price, active, recipe, recipe_verified } = body;
    const data = {};
    if (isNew) data.code = code;
    if (label !== undefined) data.label = label.trim();
    if (price !== undefined) data.price = price;
    if (active !== undefined) data.active = active;
    if (recipe !== undefined) {
      data.recipeVerified = recipe_verified ?? false;
      data.recipe = { create: recipe.map((item) => ({ materialId: item.material_id, quantity: item.quantity })) };
    }
    return data;
  }

  async function validRecipes(variants) {
    const recipe = variants.flatMap((variant) => variant.recipe?.create ?? []);
    if (!recipe.length) return true;
    const ids = [...new Set(recipe.map((item) => item.materialId))];
    const rows = await db.material.findMany({ where: { id: { in: ids } }, select: { id: true, unit: true } });
    const units = new Map(rows.map(({ id, unit }) => [id, unit]));
    return recipe.every(({ materialId, quantity }) => units.has(materialId) &&
      (units.get(materialId) !== 'pcs' || Number.isInteger(quantity)));
  }

  app.get(path, requireReader, async (_req, res) => {
    const gm = res.locals.role === 'gm';
    const rows = await db.menu.findMany({
      where: gm ? {} : { active: true, variants: { some: { active: true } } },
      orderBy: { id: 'asc' }, include: details,
    });
    return res.json({ status: 'success', data: rows.map((row) => menuData(row, gm)) });
  });

  app.post(path, requireGM, json, async (req, res) => {
    if (validationError(schemas.menuCreate, req.body ?? {})) return invalid(res);
    const { id, name, category, variants } = req.body;
    const entries = variants.map((variant) => variantFields(variant, true));
    if (!(await validRecipes(entries))) return invalid(res);
    try {
      const row = await db.menu.create({
        data: { id, name: name.trim(), category: category.trim(), variants: { create: entries } },
        include: details,
      });
      return res.status(201).json({ status: 'success', data: menuData(row, true) });
    } catch (err) {
      if (err.code === 'P2002') return sendError(res, 409, 'CONFLICT', 'Kode menu sudah dipakai.');
      throw err;
    }
  });

  app.patch(path + '/:id', requireGM, json, async (req, res) => {
    if (validationError(schemas.menuUpdate, req.body ?? {})) return invalid(res);
    const { name, category, active } = req.body;
    try {
      const row = await db.menu.update({
        where: { id: req.params.id }, data: { name: name?.trim(), category: category?.trim(), active },
        include: details,
      });
      return res.json({ status: 'success', data: menuData(row, true) });
    } catch (err) {
      if (err.code === 'P2025') return sendError(res, 404, 'NOT_FOUND', 'Menu tidak ditemukan.');
      throw err;
    }
  });

  app.post(path + '/:id/variants', requireGM, json, async (req, res) => {
    if (validationError(schemas.variantCreate, req.body ?? {})) return invalid(res);
    const data = variantFields(req.body, true);
    if (!(await validRecipes([data]))) return invalid(res);
    try {
      const row = await db.menuVariant.create({
        data: { ...data, menu: { connect: { id: req.params.id } } },
        include: { recipe: { orderBy: { materialId: 'asc' } } },
      });
      return res.status(201).json({ status: 'success', data: variantData(row, true) });
    } catch (err) {
      if (err.code === 'P2002') return sendError(res, 409, 'CONFLICT', 'Kode varian sudah dipakai.');
      if (err.code === 'P2025') return sendError(res, 404, 'NOT_FOUND', 'Menu tidak ditemukan.');
      throw err;
    }
  });

  app.patch(path + '/:id/variants/:code', requireGM, json, async (req, res) => {
    if (validationError(variantUpdate, req.body ?? {})) return invalid(res);
    const data = variantFields(req.body, false);
    if (!(await validRecipes([data]))) return invalid(res);
    const { recipe, ...fields } = data;
    const key = { menuId: req.params.id, code: req.params.code };
    const where = { menuId_code: key };
    const include = { recipe: { orderBy: { materialId: 'asc' } } };
    try {
      const row = recipe ? await db.$transaction(async (tx) => {
        await tx.menuVariant.update({ where, data: fields });
        await tx.recipeItem.deleteMany({ where: { menuId: key.menuId, variantCode: key.code } });
        return tx.menuVariant.update({ where, data: { recipe }, include });
      }) : await db.menuVariant.update({ where, data: fields, include });
      return res.json({ status: 'success', data: variantData(row, true) });
    } catch (err) {
      if (err.code === 'P2025') return sendError(res, 404, 'NOT_FOUND', 'Varian tidak ditemukan.');
      throw err;
    }
  });
}
