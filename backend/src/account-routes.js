import { schemas, uuid, validateBody, validationError } from './request-validation.js';
import bcrypt from 'bcrypt';
import { rateLimit } from 'express-rate-limit';

const publicAccount = { id: true, username: true, fullName: true, role: true, status: true, reviewedAt: true };

function accountData({ fullName, ...account }) {
  return { ...account, full_name: fullName };
}

export function registerAccountRoutes(app, { users, requireGM, requireStaff, json, sendError }) {
  const registerLimit = rateLimit({
    windowMs: 60_000,
    limit: 10,
    handler: (_req, res) => sendError(res, 429, 'RATE_LIMIT_EXCEEDED', 'Coba daftar lagi dalam satu menit.'),
  });

  app.post('/api/v1/auth/register', registerLimit, json,
    validateBody(schemas.register, sendError, 'Periksa nama lengkap, email atau username, dan panjang kata sandi.', 'Isi email atau username dan kata sandi.'),
    async (req, res) => {
    const { username, password, full_name } = req.body;
    const login = username.trim();
    try {
      const passwordHash = await bcrypt.hash(password, 12);
      const data = await users.create({
        data: {
          username: login.includes('@') ? login.toLowerCase() : login,
          fullName: full_name?.trim(),
          passwordHash,
          role: 'barista',
          status: 'pending',
        },
        select: publicAccount,
      });
      return res.status(201).set('Cache-Control', 'no-store').json({ status: 'success', data: accountData(data) });
    } catch (err) {
      if (err.code === 'P2002') return sendError(res, 409, 'CONFLICT', 'Email atau username sudah digunakan.');
      throw err;
    }
  });

  const credentialsLimit = rateLimit({
    windowMs: 60_000,
    limit: 5,
    keyGenerator: (_req, res) => res.locals.actorId,
    skipSuccessfulRequests: true,
    handler: (_req, res) => sendError(res, 429, 'RATE_LIMIT_EXCEEDED', 'Terlalu banyak percobaan. Coba lagi dalam satu menit.'),
  });

  app.patch('/api/v1/auth/credentials', requireStaff, credentialsLimit, json,
    validateBody(schemas.credentialsUpdate, sendError, 'Periksa email dan password baru. Password baru harus berbeda dan minimal 12 karakter.'),
    async (req, res) => {
      const { actorId, sessionVersion } = res.locals;
      const { current_password, login_email, new_password } = req.body;
      const account = await users.findUnique({
        where: { id: actorId },
        select: { username: true, passwordHash: true },
      });
      if (!account || !(await bcrypt.compare(current_password, account.passwordHash))) {
        return sendError(res, 403, 'INCORRECT_PASSWORD', 'Password saat ini salah.');
      }

      const username = login_email?.toLowerCase() ?? account.username;
      if (username === account.username && new_password === undefined) {
        return sendError(res, 422, 'NO_CHANGES', 'Masukkan email login atau password yang berbeda.');
      }
      try {
        const { count } = await users.updateMany({
          where: { id: actorId, sessionVersion, status: 'approved', passwordHash: account.passwordHash },
          data: {
            username,
            ...(new_password !== undefined && { passwordHash: await bcrypt.hash(new_password, 12) }),
            sessionVersion: { increment: 1 },
          },
        });
        if (!count) return sendError(res, 401, 'UNAUTHORIZED', 'Sesi berakhir. Silakan masuk kembali.');
        return res.status(204).end();
      } catch (error) {
        if (error.code === 'P2002') return sendError(res, 409, 'EMAIL_IN_USE', 'Email login sudah dipakai akun lain.');
        throw error;
      }
    });

  app.get('/api/v1/users', requireGM, async (_req, res) => {
    const data = await users.findMany({
      select: publicAccount, orderBy: [{ status: 'asc' }, { username: 'asc' }],
    });
    return res.json({ status: 'success', data: data.map(accountData) });
  });

  app.patch('/api/v1/users/:id/approval', requireGM, json,
    validateBody(schemas.approval, sendError, 'Pilih setujui atau tolak.'), async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    if (validationError(uuid, id)) return sendError(res, 422, 'VALIDATION_ERROR', 'Pilih setujui atau tolak.');
    await users.updateMany({
      where: { id, role: 'barista', status: 'pending' },
      data: { status, reviewedById: res.locals.actorId, reviewedAt: new Date() },
    });
    const data = await users.findUnique({ where: { id }, select: publicAccount });
    if (!data) return sendError(res, 404, 'NOT_FOUND', 'Akun tidak ditemukan.');
    if (data.role !== 'barista' || data.status !== status || !data.reviewedAt) {
      return sendError(res, 409, 'CONFLICT', 'Pengajuan ini sudah diputuskan atau tidak dapat diubah.');
    }
    return res.json({ status: 'success', data: accountData(data) });
  });
}
