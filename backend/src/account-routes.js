import bcrypt from 'bcrypt';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import jwt from 'jsonwebtoken';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const publicAccount = { id: true, username: true, role: true, status: true, reviewedAt: true };

export function registerAccountRoutes(app, { users, jwtSecret, sendError }) {
  const json = express.json({ limit: '16kb' });
  const registerLimit = rateLimit({
    windowMs: 60_000,
    limit: 10,
    handler: (_req, res) => sendError(res, 429, 'RATE_LIMIT_EXCEEDED', 'Coba daftar lagi dalam satu menit.'),
  });

  async function requireGM(req, res, next) {
    res.set('Cache-Control', 'no-store');
    const token = /^Bearer\s+(\S+)$/i.exec(req.get('Authorization') ?? '')?.[1];
    let id;
    try {
      id = jwt.verify(token, jwtSecret, { algorithms: ['HS256'], issuer: 'hidji-backend' }).sub;
    } catch {
      return sendError(res, 401, 'UNAUTHORIZED', 'Silakan masuk kembali.');
    }
    if (typeof id !== 'string' || !uuid.test(id)) {
      return sendError(res, 401, 'UNAUTHORIZED', 'Silakan masuk kembali.');
    }
    const actor = await users.findUnique({ where: { id }, select: { role: true, status: true } });
    if (!actor) return sendError(res, 401, 'UNAUTHORIZED', 'Silakan masuk kembali.');
    if (actor.role !== 'gm' || actor.status !== 'approved') {
      return sendError(res, 403, 'FORBIDDEN', 'Hanya GM yang bisa mengelola pengguna.');
    }
    res.locals.actorId = id;
    next();
  }

  app.post('/api/v1/auth/register', registerLimit, json, async (req, res) => {
    const body = req.body ?? {};
    const { username, password } = body;
    if (username === undefined || password === undefined) {
      return sendError(res, 400, 'BAD_REQUEST', 'Username dan kata sandi wajib diisi.');
    }
    if (Object.keys(body).some((field) => !['username', 'password'].includes(field)) ||
        typeof username !== 'string' || !/^[a-z0-9._-]{3,64}$/i.test(username.trim()) ||
        typeof password !== 'string' || password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) {
      return sendError(res, 422, 'VALIDATION_ERROR', 'Cek format username dan panjang kata sandi.');
    }
    try {
      const passwordHash = await bcrypt.hash(password, 12);
      const data = await users.create({
        data: { username: username.trim(), passwordHash, role: 'barista', status: 'pending' },
        select: publicAccount,
      });
      return res.status(201).set('Cache-Control', 'no-store').json({ status: 'success', data });
    } catch (err) {
      if (err.code === 'P2002') return sendError(res, 409, 'CONFLICT', 'Username sudah digunakan.');
      throw err;
    }
  });

  app.get('/api/v1/users', requireGM, async (_req, res) => {
    const data = await users.findMany({
      select: publicAccount, orderBy: [{ status: 'asc' }, { username: 'asc' }],
    });
    return res.json({ status: 'success', data });
  });

  app.patch('/api/v1/users/:id/approval', requireGM, json, async (req, res) => {
    const { id } = req.params;
    const body = req.body ?? {};
    const { status } = body;
    if (!uuid.test(id) || Object.keys(body).length !== 1 || !['approved', 'rejected'].includes(status)) {
      return sendError(res, 422, 'VALIDATION_ERROR', 'Pilih setujui atau tolak.');
    }
    await users.updateMany({
      where: { id, role: 'barista', status: 'pending' },
      data: { status, reviewedById: res.locals.actorId, reviewedAt: new Date() },
    });
    const data = await users.findUnique({ where: { id }, select: publicAccount });
    if (!data) return sendError(res, 404, 'NOT_FOUND', 'Akun tidak ditemukan.');
    if (data.role !== 'barista' || data.status !== status || !data.reviewedAt) {
      return sendError(res, 409, 'CONFLICT', 'Pengajuan ini sudah diputuskan atau tidak dapat diubah.');
    }
    return res.json({ status: 'success', data });
  });
}
