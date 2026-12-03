import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';

const path = '/api/v1/sales';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const code = /^[A-Z][A-Z0-9_-]{0,31}$/;
const durationMs = 5 * 60 * 1000;
const maxRupiah = 2_147_483_647;
const finalStates = ['succeeded', 'failed', 'timeout'];
const unresolvedMilkAddOns = new Set(['M13', 'M14']);

class SaleError extends Error {
  constructor(status, code, message, details = []) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function output(sale, now) {
  const timedOut = sale.status === 'pending' && sale.expiresAt <= now;
  return {
    id: sale.id,
    status: timedOut ? 'timeout' : sale.status,
    reason: timedOut ? 'expired' : sale.reason,
    payment_method: sale.paymentMethod,
    total: sale.total,
    cash_received: sale.cashReceived,
    change: sale.change,
    created_at: sale.createdAt,
    expires_at: sale.expiresAt,
    confirmed_at: sale.confirmedAt,
    confirmed_after_timeout: sale.confirmedAfterTimeout,
    review_required: sale.reviewRequired,
    items: sale.items,
  };
}

function receipt(res, sale, now, status = 200) {
  return res.status(status).json({ status: 'success', data: output(sale, now), server_time: now });
}

function parseOrder(body) {
  const { client_request_id, payment_method, items } = body ?? {};
  if (typeof client_request_id !== 'string' || !uuid.test(client_request_id) ||
      !['cash', 'qr'].includes(payment_method) || !Array.isArray(items) || !items.length ||
      items.length > 50 || items.some((item) =>
        !item || typeof item.menu_id !== 'string' || !code.test(item.menu_id) ||
        typeof item.variant !== 'string' || !code.test(item.variant) ||
        !Number.isInteger(item.qty) || item.qty < 1 || item.qty > 100)) {
    throw new SaleError(422, 'VALIDATION_ERROR', 'Periksa metode bayar dan isi keranjang.');
  }
  const grouped = new Map();
  for (const { menu_id, variant, qty } of items) {
    const key = menu_id + ':' + variant;
    const quantity = (grouped.get(key)?.qty ?? 0) + qty;
    if (quantity > 100) throw new SaleError(422, 'VALIDATION_ERROR', 'Maksimal 100 per varian.');
    grouped.set(key, { menu_id, variant, qty: quantity });
  }
  return {
    clientRequestId: client_request_id.toLowerCase(),
    paymentMethod: payment_method,
    items: [...grouped.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, item]) => item),
  };
}

async function transact(db, action) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await db.$transaction(action, { isolationLevel: 'Serializable' });
    } catch (err) {
      if (!['P2034', 'P2002'].includes(err.code)) throw err;
      if (attempt >= 4) throw new SaleError(503, 'CHECKOUT_BUSY', 'Checkout sedang sibuk. Coba lagi.');
    }
  }
}

async function snapshot(tx, items, allowDraftRecipes) {
  const variants = await tx.menuVariant.findMany({
    where: { active: true, menu: { active: true },
      OR: items.map(({ menu_id, variant }) => ({ menuId: menu_id, code: variant })) },
    include: { recipe: true },
  });
  const lookup = new Map(variants.map((variant) => [variant.menuId + ':' + variant.code, variant]));
  const required = new Map();
  const lines = items.map((item) => {
    const variant = lookup.get(item.menu_id + ':' + item.variant);
    if (!variant?.recipe.length || unresolvedMilkAddOns.has(item.menu_id) ||
        (!allowDraftRecipes && !variant.recipeVerified)) {
      throw new SaleError(422, 'MENU_UNAVAILABLE', 'Menu atau resep ini belum tersedia untuk dijual.', [item]);
    }
    for (const { materialId, quantity } of variant.recipe) {
      const accumulated = required.get(materialId) ?? new Prisma.Decimal(0);
      required.set(materialId, accumulated.plus(quantity.mul(item.qty)));
    }
    return { ...item, unit_price: variant.price };
  });
  const total = lines.reduce((sum, item) => sum + item.qty * item.unit_price, 0);
  if (total > maxRupiah) throw new SaleError(422, 'VALIDATION_ERROR', 'Total transaksi terlalu besar.');
  const ingredients = [...required].map(([materialId, quantity]) => ({ materialId, quantity }));
  return { lines, total, ingredients };
}

export async function readReservedStock(tx, ids, excludeSaleId) {
  const reservations = await tx.saleIngredient.groupBy({
    by: ['materialId'],
    where: {
      materialId: { in: ids },
      ...(excludeSaleId && { saleId: { not: excludeSaleId } }),
      sale: { status: { in: ['pending', 'timeout'] } },
    },
    _sum: { quantity: true },
  });
  return new Map(reservations.map((row) => [row.materialId, row._sum.quantity]));
}

async function outOfStock(tx, ingredients, excludeSaleId) {
  const ids = ingredients.map(({ materialId }) => materialId);
  const materials = await tx.material.findMany({
    where: { id: { in: ids } }, select: { id: true, currentStock: true },
  });
  const stock = new Map(materials.map(({ id, currentStock }) => [id, currentStock]));
  const reserved = await readReservedStock(tx, ids, excludeSaleId);
  return ingredients.filter(({ materialId, quantity }) =>
    !stock.get(materialId)?.minus(reserved.get(materialId) ?? 0).gte(quantity),
  ).map(({ materialId }) => ({ material_id: materialId }));
}

async function savePayment(tx, sale, actorId, now, late, cashReceived, change) {
  const ingredients = [...sale.ingredients].sort((a, b) => a.materialId.localeCompare(b.materialId));
  for (const { materialId, quantity } of ingredients) {
    const material = await tx.material.update({
      where: { id: materialId }, data: { currentStock: { decrement: quantity } },
    });
    await tx.stockMutation.create({ data: {
      actorId, clientRequestId: randomUUID(), materialId, saleId: sale.id,
      type: 'sale', quantity: quantity.neg(), stockAfter: material.currentStock,
    } });
  }
  return tx.sale.update({
    where: { id: sale.id },
    data: { status: 'succeeded', reason: null, cashReceived, change, confirmedAt: now,
      confirmedAfterTimeout: late, reviewRequired: false },
  });
}

export function registerSalesRoutes(app, { db, requireReader, json, allowDraftRecipes }) {
  const handle = (action) => async (req, res) => {
    try {
      return await action(req, res);
    } catch (err) {
      if (!(err instanceof SaleError)) throw err;
      return res.status(err.status).json({
        status: 'error', error: { code: err.code, message: err.message, details: err.details },
      });
    }
  };

  const ownerScope = (res) => res.locals.role === 'gm' ? {} : { actorId: res.locals.actorId };
  async function getSale(client, id, scope, include) {
    const sale = uuid.test(id) && await client.sale.findFirst({ where: { id, ...scope }, include });
    if (!sale) throw new SaleError(404, 'NOT_FOUND', 'Pesanan tidak ditemukan.');
    return sale;
  }

  app.post(path, requireReader, json, handle(async (req, res) => {
    const { items, paymentMethod, clientRequestId } = parseOrder(req.body);
    const actorId = res.locals.actorId;
    const requestFingerprint = JSON.stringify({ paymentMethod, items });
    const result = await transact(db, async (tx) => {
      const now = new Date();
      const existing = await tx.sale.findUnique({
        where: { actorId_clientRequestId: { actorId, clientRequestId } },
      });
      if (existing) {
        if (existing.requestFingerprint !== requestFingerprint) {
          throw new SaleError(409, 'CONFLICT', 'ID pesanan sudah dipakai untuk keranjang berbeda.');
        }
        return { sale: existing, now, status: 200 };
      }
      const { lines, total, ingredients } = await snapshot(tx, items, allowDraftRecipes);
      const missing = await outOfStock(tx, ingredients);
      if (missing.length) throw new SaleError(409, 'STOCK_UNAVAILABLE', 'Stok tidak cukup.', missing);
      const sale = await tx.sale.create({ data: {
        actorId, clientRequestId, requestFingerprint, paymentMethod, total, items: lines,
        createdAt: now, expiresAt: new Date(now.getTime() + durationMs),
        ingredients: { create: ingredients },
      } });
      return { sale, now, status: 201 };
    });
    return receipt(res, result.sale, result.now, result.status);
  }));

  app.get(path, requireReader, handle(async (req, res) => {
    const { status, cursor } = req.query;
    const limit = Number(req.query.limit ?? 20);
    if ((status !== undefined && !finalStates.includes(status)) || !Number.isInteger(limit) ||
        limit < 1 || limit > 100 || (cursor !== undefined && typeof cursor !== 'string')) {
      throw new SaleError(422, 'VALIDATION_ERROR', 'Filter riwayat tidak valid.');
    }
    const now = new Date();
    const expired = { status: 'pending', expiresAt: { lte: now } };
    const statuses = status === 'timeout' ? [{ status }, expired] :
      status ? [{ status }] : [{ status: { in: finalStates } }, expired];
    const scope = ownerScope(res);
    const previous = cursor ? await getSale(db, cursor, scope) : null;
    const clauses = [{ OR: statuses }];
    if (previous) clauses.push({ OR: [
      { createdAt: { lt: previous.createdAt } },
      { createdAt: previous.createdAt, id: { lt: previous.id } },
    ] });
    const rows = await db.sale.findMany({
      where: { ...scope, AND: clauses },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: limit + 1,
    });
    const page = rows.slice(0, limit);
    return res.json({ status: 'success', data: page.map((sale) => output(sale, now)),
      next_cursor: rows.length > limit ? page.at(-1).id : null, server_time: now });
  }));

  app.get(path + '/:id', requireReader, handle(async (req, res) => {
    const sale = await getSale(db, req.params.id, ownerScope(res));
    return receipt(res, sale, new Date());
  }));

  app.post(path + '/:id/cancel', requireReader, json, handle(async (req, res) => {
    const { sale, now } = await transact(db, async (tx) => {
      const current = await getSale(tx, req.params.id, ownerScope(res));
      const now = new Date();
      const { status } = output(current, now);
      const gm = res.locals.role === 'gm';
      const isCancellation = status === 'failed' && current.reason === 'cancelled';
      const mayManage = current.actorId === res.locals.actorId || (gm && (status === 'timeout' || isCancellation));
      if (!mayManage || (current.reviewRequired && !gm)) {
        throw new SaleError(403, 'FORBIDDEN', 'Pembatalan pesanan ini perlu ditangani GM.');
      }
      if (isCancellation) return { sale: current, now };
      if (status !== 'pending' && status !== 'timeout') {
        throw new SaleError(409, 'INVALID_SALE_STATE', 'Pesanan ini sudah selesai diproses.');
      }
      const sale = await tx.sale.update({
        where: { id: current.id }, data: { status: 'failed', reason: 'cancelled' },
      });
      return { sale, now };
    });
    return receipt(res, sale, now);
  }));

  const confirm = (late) => handle(async (req, res) => {
    const actorId = res.locals.actorId;
    const scope = late ? ownerScope(res) : { actorId };
    const result = await transact(db, async (tx) => {
      const current = await getSale(tx, req.params.id, scope, { ingredients: true });
      const now = new Date();
      if (current.status === 'succeeded' && current.confirmedAfterTimeout === late) return { sale: current, now };
      const { status } = output(current, now);
      if (!late && status === 'timeout') throw new SaleError(409, 'SALE_TIMEOUT', 'Waktu pembayaran habis.');
      if (late ? status !== 'timeout' : status !== 'pending') {
        throw new SaleError(409, 'INVALID_SALE_STATE', 'Pesanan ini tidak dapat dikonfirmasi.');
      }
      let cashReceived = null;
      let change = null;
      if (current.paymentMethod === 'cash') {
        cashReceived = req.body?.cash_received;
        if (!Number.isInteger(cashReceived) || cashReceived < 0 || cashReceived > maxRupiah) {
          throw new SaleError(422, 'VALIDATION_ERROR', 'Masukkan jumlah uang tunai dalam rupiah.');
        }
        if (cashReceived < current.total) {
          throw new SaleError(422, 'CASH_INSUFFICIENT', 'Uang tunai belum cukup.',
            [{ shortfall: current.total - cashReceived }]);
        }
        change = cashReceived - current.total;
      }
      const missing = await outOfStock(tx, current.ingredients, current.id);
      if (missing.length) {
        if (late && !current.reviewRequired) {
          await tx.sale.update({ where: { id: current.id },
            data: { status: 'timeout', reason: 'expired', reviewRequired: true } });
        }
        return { missing };
      }
      const sale = await savePayment(tx, current, actorId, now, late, cashReceived, change);
      return { sale, now };
    });
    if (result.missing) throw new SaleError(409, 'STOCK_UNAVAILABLE', 'Stok tidak cukup.', result.missing);
    return receipt(res, result.sale, result.now);
  });

  app.post(path + '/:id/confirm', requireReader, json, confirm(false));
  app.post(path + '/:id/confirm-late', requireReader, json, confirm(true));
}
