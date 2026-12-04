import bcrypt from 'bcrypt';
import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { Prisma } from '@prisma/client';
import { registerMenuRoutes } from './menu-routes.js';
import { readReservedStock, registerSalesRoutes } from './sales-routes.js';
import { registerCashRoutes } from './cash-routes.js';
import { createForecastReader } from './forecast.js';
import { registerAIRoutes } from './ai-routes.js';
import { registerAccountRoutes } from './account-routes.js';

const dummyHash = await bcrypt.hash('hidji-invalid-login', 12);

function sendError(res, status, code, message) {
  return res.status(status).json({ status: 'error', error: { code, message, details: [] } });
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const materialId = /^[A-Z][A-Z0-9_-]{0,31}$/;
const hasText = (value) => typeof value === 'string' && value.trim().length > 0 &&
  value.trim().length <= 100 && !value.includes('\0');
const validQuantity = (value) => typeof value === 'number' && Number.isFinite(value) &&
  value >= 0 && value <= 1e9 && new Prisma.Decimal(value).decimalPlaces() <= 4;

function materialData(material) {
  let status = 'aman';
  if (material.currentStock.lte(0)) status = 'habis';
  else if (material.currentStock.lte(material.minimumStock)) status = 'menipis';

  return {
    id: material.id,
    name: material.name,
    category: material.category,
    unit: material.unit,
    current_stock: Number(material.currentStock),
    minimum_stock: Number(material.minimumStock),
    status,
    pack_size: material.packSize == null ? null : Number(material.packSize),
    supplier_id: material.supplierId ?? null,
  };
}

function mutationData(mutation) {
  return {
    id: mutation.id,
    material_id: mutation.materialId,
    type: mutation.type,
    quantity: Number(mutation.quantity),
    stock_after: Number(mutation.stockAfter),
    ...(mutation.type === 'adjustment' && {
      stock_before: Number(mutation.stockBefore),
      reason: mutation.reason,
    }),
    created_at: mutation.createdAt,
    actor_id: mutation.actorId,
    client_request_id: mutation.clientRequestId,
  };
}

export function createApp({ users, materials, db, jwtSecret, frontendOrigin, aiService }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: frontendOrigin }));

  const loginLimit = rateLimit({
    windowMs: 60_000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    handler: (_req, res) =>
      sendError(res, 429, 'RATE_LIMIT_EXCEEDED', 'Terlalu banyak percobaan login. Coba lagi nanti.'),
  });

  app.post('/api/v1/auth/login', loginLimit, express.json({ limit: '16kb' }), async (req, res) => {
    const { username, password } = req.body ?? {};
    if (username === undefined || password === undefined) {
      return sendError(res, 400, 'BAD_REQUEST', 'Username dan password wajib diisi.');
    }

    if (
      typeof username !== 'string' || !username.trim() || username.trim().length > 64 ||
      typeof password !== 'string' || !password || Buffer.byteLength(password, 'utf8') > 72
    ) {
      return sendError(res, 422, 'VALIDATION_ERROR', 'Username atau password tidak valid.');
    }

    const user = await users.findUnique({
      where: { username: username.trim() },
      select: { id: true, role: true, status: true, passwordHash: true },
    });
    const matches = await bcrypt.compare(password, user?.passwordHash ?? dummyHash);
    if (!user || !matches) {
      return sendError(res, 401, 'UNAUTHORIZED', 'Username atau password salah.');
    }
    if (user.status !== 'approved') {
      const pending = user.status === 'pending';
      return sendError(res, 403, pending ? 'ACCOUNT_PENDING' : 'ACCOUNT_REJECTED',
        pending ? 'Akun menunggu persetujuan GM.' : 'Pendaftaran akun ditolak.');
    }

    const token = jwt.sign({ role: user.role }, jwtSecret, {
      algorithm: 'HS256',
      subject: user.id,
      issuer: 'hidji-backend',
      expiresIn: '1h',
    });
    return res.set('Cache-Control', 'no-store').json({ token, role: user.role });
  });

  const requireRole = (...roles) => async (req, res, next) => {
    const authorization = req.get('Authorization') ?? '';
    const match = /^Bearer\s+(\S+)$/i.exec(authorization);
    let claims;
    try {
      if (!match) throw new Error('Missing token');
      claims = jwt.verify(match[1], jwtSecret, { algorithms: ['HS256'], issuer: 'hidji-backend' });
      if (typeof claims.sub !== 'string' || !uuid.test(claims.sub)) {
        throw new Error('Invalid subject');
      }
    } catch {
      return sendError(res, 401, 'UNAUTHORIZED', 'Token tidak valid atau kedaluwarsa.');
    }

    const user = await users.findUnique({ where: { id: claims.sub }, select: { role: true, status: true } });
    if (!user) return sendError(res, 401, 'UNAUTHORIZED', 'Akun tidak ditemukan.');
    if (user.status !== 'approved' || !roles.includes(user.role)) {
      return sendError(res, 403, 'FORBIDDEN', 'Akses ditolak.');
    }

    res.locals.actorId = claims.sub;
    res.locals.role = user.role;
    res.set('Cache-Control', 'no-store');
    next();
  };

  const requireGM = requireRole('gm');
  const json = express.json({ limit: '16kb' });
  const readForecast = createForecastReader({ db, aiService });
  registerAIRoutes(app, { db, requireGM, json, sendError, materialData, aiService, readForecast });
  registerAccountRoutes(app, { users, requireGM, json, sendError });
  registerMenuRoutes(app, {
    db, requireGM, requireReader: requireRole('barista', 'gm'), json, sendError, hasText, validQuantity,
  });
  registerSalesRoutes(app, {
    db, requireReader: requireRole('barista', 'gm'), json,
    allowDraftRecipes: process.env.NODE_ENV !== 'production',
  });
  registerCashRoutes(app, { db, requireGM, json, sendError, materialData, readForecast });

  app.get('/api/v1/materials', requireRole('barista', 'gm'), async (_req, res) => {
    const data = await db.$transaction(async (tx) => {
      const rows = await tx.material.findMany({ orderBy: { id: 'asc' } });
      const reserved = await readReservedStock(tx, rows.map(({ id }) => id));
      return rows.map((material) => {
        const reservedStock = reserved.get(material.id) ?? 0;
        return {
          ...materialData(material),
          reserved_stock: Number(reservedStock),
          available_stock: Number(Prisma.Decimal.max(0, material.currentStock.minus(reservedStock))),
        };
      });
    }, { isolationLevel: 'RepeatableRead' });
    return res.json({ status: 'success', data });
  });

  const saveMaterial = (isNew) => async (req, res) => {
    const body = req.body ?? {};
    const { id, name, category, unit, minimum_stock, pack_size, supplier_id } = body;
    const required = ['id', 'name', 'category', 'unit', 'minimum_stock'];
    if (isNew && required.some((field) => !Object.hasOwn(body, field))) {
      return sendError(res, 400, 'BAD_REQUEST', 'Lengkapi data bahan.');
    }
    const editable = ['name', 'category', 'minimum_stock', 'pack_size', 'supplier_id'];
    const fields = isNew ? [...editable, 'id', 'unit'] : editable;
    if (
      !Object.keys(body).length || Object.keys(body).some((field) => !fields.includes(field)) ||
      (isNew && (typeof id !== 'string' || !materialId.test(id) || !['gram', 'ml', 'pcs'].includes(unit))) ||
      (name !== undefined && !hasText(name)) ||
      (category !== undefined && !hasText(category)) ||
      (minimum_stock !== undefined && !validQuantity(minimum_stock)) ||
      (pack_size != null && (!validQuantity(pack_size) || pack_size === 0)) ||
      (supplier_id != null && !hasText(supplier_id))
    ) {
      return sendError(res, 422, 'VALIDATION_ERROR', 'Data bahan tidak valid.');
    }

    const data = {};
    if (name !== undefined) data.name = name.trim();
    if (category !== undefined) data.category = category.trim();
    if (minimum_stock !== undefined) data.minimumStock = minimum_stock;
    if (pack_size !== undefined) data.packSize = pack_size;
    if (supplier_id !== undefined) data.supplierId = supplier_id?.trim() ?? null;
    try {
      const material = isNew
        ? await materials.create({ data: { ...data, id, unit, currentStock: 0 } })
        : await materials.update({ where: { id: req.params.id }, data });
      return res.status(isNew ? 201 : 200).json({ status: 'success', data: materialData(material) });
    } catch (err) {
      if (err.code === 'P2002') return sendError(res, 409, 'CONFLICT', 'Kode bahan sudah dipakai.');
      if (err.code === 'P2025') return sendError(res, 404, 'NOT_FOUND', 'Bahan tidak ditemukan.');
      throw err;
    }
  };

  app.post('/api/v1/materials', requireGM, json, saveMaterial(true));
  app.patch('/api/v1/materials/:id', requireGM, json, saveMaterial(false));

  app.post('/api/v1/stock/in', requireGM, json, async (req, res) => {
    const { client_request_id, material_id, quantity } = req.body ?? {};
    if ([client_request_id, material_id, quantity].includes(undefined)) {
      return sendError(res, 400, 'BAD_REQUEST', 'Lengkapi data stok masuk.');
    }
    if (typeof client_request_id !== 'string' || !uuid.test(client_request_id) ||
        typeof material_id !== 'string' || !materialId.test(material_id) ||
        !validQuantity(quantity) || quantity === 0) {
      return sendError(res, 422, 'VALIDATION_ERROR', 'Data stok masuk tidak valid.');
    }

    const actorId = res.locals.actorId;
    const requestKey = { actorId_clientRequestId: { actorId, clientRequestId: client_request_id } };
    const replay = (previous) => {
      if (previous.materialId !== material_id || !previous.quantity.eq(quantity) || previous.type !== 'stock_in') {
        return sendError(res, 409, 'CONFLICT', 'ID permintaan sudah dipakai untuk data berbeda.');
      }
      return res.json({ status: 'success', data: mutationData(previous) });
    };
    const existing = await db.stockMutation.findUnique({ where: requestKey });
    if (existing) return replay(existing);

    const selected = await materials.findUnique({ where: { id: material_id }, select: { unit: true } });
    if (!selected) return sendError(res, 404, 'NOT_FOUND', 'Bahan tidak ditemukan.');
    if (selected.unit === 'pcs' && !Number.isInteger(quantity)) {
      return sendError(res, 422, 'VALIDATION_ERROR', 'Jumlah pcs harus berupa bilangan bulat.');
    }

    try {
      const mutation = await db.$transaction(async (tx) => {
        const material = await tx.material.update({
          where: { id: material_id },
          data: { currentStock: { increment: quantity } },
        });
        return tx.stockMutation.create({
          data: { actorId, clientRequestId: client_request_id, materialId: material_id,
            type: 'stock_in', quantity, stockAfter: material.currentStock },
        });
      });
      return res.status(201).json({ status: 'success', data: mutationData(mutation) });
    } catch (err) {
      if (err.code === 'P2025') return sendError(res, 404, 'NOT_FOUND', 'Bahan tidak ditemukan.');
      if (err.code !== 'P2002') throw err;
      const previous = await db.stockMutation.findUnique({ where: requestKey });
      if (!previous) throw err;
      return replay(previous);
    }
  });

  app.post('/api/v1/stock/adjustments', requireGM, json, async (req, res) => {
    const body = req.body ?? {};
    const { client_request_id, material_id, expected_stock, counted_stock, reason } = body;
    const fields = ['client_request_id', 'material_id', 'expected_stock', 'counted_stock', 'reason'];
    if (fields.some((field) => !Object.hasOwn(body, field))) {
      return sendError(res, 400, 'BAD_REQUEST', 'Lengkapi data koreksi stok.');
    }
    if (Object.keys(body).some((field) => !fields.includes(field)) ||
        typeof client_request_id !== 'string' || !uuid.test(client_request_id) ||
        typeof material_id !== 'string' || !materialId.test(material_id) ||
        !validQuantity(expected_stock) || !validQuantity(counted_stock) || !hasText(reason)) {
      return sendError(res, 422, 'VALIDATION_ERROR', 'Data koreksi stok tidak valid.');
    }

    const actorId = res.locals.actorId;
    const clientRequestId = client_request_id.toLowerCase();
    const requestKey = { actorId_clientRequestId: { actorId, clientRequestId } };
    const replay = (row) => {
      if (row.type !== 'adjustment' || row.materialId !== material_id ||
          !row.stockBefore.eq(expected_stock) || !row.stockAfter.eq(counted_stock) || row.reason !== reason.trim()) {
        return sendError(res, 409, 'CONFLICT', 'ID permintaan sudah dipakai untuk data berbeda.');
      }
      return res.json({ status: 'success', data: mutationData(row) });
    };

    let result;
    try {
      result = await db.$transaction(async (tx) => {
        const existing = await tx.stockMutation.findUnique({ where: requestKey });
        if (existing) return { existing };
        const material = await tx.material.findUnique({
          where: { id: material_id }, select: { unit: true },
        });
        if (!material) return { missing: true };
        if (material.unit === 'pcs' && (!Number.isInteger(expected_stock) || !Number.isInteger(counted_stock))) {
          return { invalidUnit: true };
        }
        const updated = await tx.material.updateMany({
          where: { id: material_id, currentStock: expected_stock },
          data: { currentStock: counted_stock },
        });
        if (!updated.count) return { stale: true };
        const row = await tx.stockMutation.create({ data: {
          actorId, clientRequestId, materialId: material_id, type: 'adjustment',
          quantity: new Prisma.Decimal(counted_stock).minus(expected_stock),
          stockBefore: expected_stock, stockAfter: counted_stock, reason: reason.trim(),
        } });
        return { row };
      }, { isolationLevel: 'ReadCommitted' });
    } catch (err) {
      if (err.code !== 'P2002') throw err;
      const existing = await db.stockMutation.findUnique({ where: requestKey });
      if (!existing) throw err;
      return replay(existing);
    }

    if (result.existing) return replay(result.existing);
    if (result.missing) return sendError(res, 404, 'NOT_FOUND', 'Bahan tidak ditemukan.');
    if (result.invalidUnit) return sendError(res, 422, 'VALIDATION_ERROR', 'Jumlah pcs harus berupa bilangan bulat.');
    if (result.stale) {
      const existing = await db.stockMutation.findUnique({ where: requestKey });
      if (existing) return replay(existing);
      const material = await materials.findUnique({ where: { id: material_id }, select: { currentStock: true } });
      if (!material) return sendError(res, 404, 'NOT_FOUND', 'Bahan tidak ditemukan.');
      return res.status(409).json({ status: 'error', error: {
        code: 'STOCK_CHANGED', message: 'Stok sudah berubah. Periksa angka terbaru sebelum menyimpan koreksi.',
        details: [{ current_stock: Number(material.currentStock) }],
      } });
    }
    return res.status(201).json({ status: 'success', data: mutationData(result.row) });
  });

  app.get('/api/v1/stock/mutations', requireGM, async (_req, res) => {
    const rows = await db.stockMutation.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 100,
    });
    return res.json({ status: 'success', data: rows.map(mutationData) });
  });

  app.use((_req, res) => sendError(res, 404, 'NOT_FOUND', 'Endpoint tidak ditemukan.'));
  app.use((err, _req, res, next) => {
    if (res.headersSent) return next(err);
    if (err.type === 'entity.parse.failed') {
      return sendError(res, 400, 'BAD_REQUEST', 'Format JSON tidak valid.');
    }
    if (err.type === 'entity.too.large') {
      return sendError(res, 413, 'PAYLOAD_TOO_LARGE', 'Ukuran request terlalu besar.');
    }

    console.error('API request failed', err.name, err.code);
    return sendError(res, 500, 'INTERNAL_ERROR', 'Terjadi kesalahan pada server.');
  });

  return app;
}
