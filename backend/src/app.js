import bcrypt from 'bcrypt';
import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import jwt from 'jsonwebtoken';

const dummyHash = await bcrypt.hash('hidji-invalid-login', 12);

function sendError(res, status, code, message) {
  return res.status(status).json({ status: 'error', error: { code, message, details: [] } });
}

export function createApp({ users, materials, jwtSecret, frontendOrigin }) {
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
      select: { id: true, role: true, passwordHash: true },
    });
    const matches = await bcrypt.compare(password, user?.passwordHash ?? dummyHash);
    if (!user || !matches) {
      return sendError(res, 401, 'UNAUTHORIZED', 'Username atau password salah.');
    }

    const token = jwt.sign({ role: user.role }, jwtSecret, {
      algorithm: 'HS256',
      subject: user.id,
      issuer: 'hidji-backend',
      expiresIn: '1h',
    });
    return res.set('Cache-Control', 'no-store').json({ token, role: user.role });
  });

  app.get('/api/v1/materials', async (req, res) => {
    const authorization = req.get('Authorization') ?? '';
    const match = /^Bearer\s+(\S+)$/i.exec(authorization);
    let claims;
    try {
      if (!match) throw new Error('Missing token');
      claims = jwt.verify(match[1], jwtSecret, { algorithms: ['HS256'], issuer: 'hidji-backend' });
      if (typeof claims.sub !== 'string' ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(claims.sub)) {
        throw new Error('Invalid subject');
      }
    } catch {
      return sendError(res, 401, 'UNAUTHORIZED', 'Token tidak valid atau kedaluwarsa.');
    }

    const user = await users.findUnique({ where: { id: claims.sub }, select: { role: true } });
    if (!user) return sendError(res, 401, 'UNAUTHORIZED', 'Akun tidak ditemukan.');
    if (!['barista', 'gm'].includes(user.role)) {
      return sendError(res, 403, 'FORBIDDEN', 'Akses ditolak.');
    }

    const rows = await materials.findMany({ orderBy: { id: 'asc' } });
    const data = rows.map((material) => ({
      id: material.id,
      name: material.name,
      category: material.category,
      unit: material.unit,
      current_stock: Number(material.currentStock),
      minimum_stock: Number(material.minimumStock),
      status: material.currentStock.lte(0) ? 'habis' :
        material.currentStock.lte(material.minimumStock) ? 'menipis' : 'aman',
    }));
    return res.set('Cache-Control', 'no-store').json({ status: 'success', data });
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
