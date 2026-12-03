import { tomorrowInJakarta, validForecastDate } from './forecast.js';

const withdrawalPath = '/api/v1/cash/withdrawals';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const maxAmount = 2_147_483_647;
const jakartaDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' });

async function readLedger(db, start, end) {
  const [totals] = await db.$queryRaw`
    SELECT sales.*, withdrawals.*
    FROM (
      SELECT
        COALESCE(SUM(total) FILTER (WHERE payment_method = 'cash'), 0) AS cash_all,
        COALESCE(SUM(total) FILTER (WHERE payment_method = 'cash'
          AND confirmed_at >= ${start} AND confirmed_at < ${end}), 0) AS cash_today,
        COALESCE(SUM(total) FILTER (WHERE payment_method = 'qr'
          AND confirmed_at >= ${start} AND confirmed_at < ${end}), 0) AS qr_today
      FROM sales
      WHERE status = 'succeeded'
    ) AS sales
    CROSS JOIN (
      SELECT COALESCE(SUM(amount), 0) AS withdrawn_all,
        COALESCE(SUM(amount) FILTER (WHERE created_at >= ${start} AND created_at < ${end}), 0) AS withdrawn_today
      FROM cash_withdrawals
    ) AS withdrawals
  `;
  return { ...totals, available: totals.cash_all - totals.withdrawn_all };
}

function dayBounds(now) {
  const date = jakartaDate.format(now);
  const start = new Date(date + 'T00:00:00+07:00');
  const end = new Date(start.getTime() + 86_400_000);
  return { date, start, end };
}

function rupiah(value) {
  const amount = Number(value);
  if (!Number.isSafeInteger(amount)) throw new RangeError('Rupiah total exceeds safe JSON integer range');
  return amount;
}

function withdrawalData(row) {
  return {
    id: row.id,
    client_request_id: row.clientRequestId,
    actor_id: row.actorId,
    amount: row.amount,
    created_at: row.createdAt,
  };
}

async function recordWithdrawal(db, key, amount) {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      return await db.$transaction(async (tx) => {
        const existing = await tx.cashWithdrawal.findUnique({ where: { actorId_clientRequestId: key } });
        if (existing) return existing.amount === amount ? { row: existing, status: 200 } : { status: 409 };

        const { start, end } = dayBounds(new Date());
        const { available } = await readLedger(tx, start, end);
        if (available < BigInt(amount)) return { status: 422, available };

        const row = await tx.cashWithdrawal.create({ data: { ...key, amount } });
        return { row, status: 201 };
      }, { isolationLevel: 'Serializable' });
    } catch (err) {
      if (!['P2034', 'P2002'].includes(err.code)) throw err;
    }
  }
  return { status: 503 };
}

export function registerCashRoutes(app, { db, requireGM, json, sendError, materialData, readForecast }) {
  app.get('/api/v1/dashboard/summary', requireGM, async (req, res) => {
    const now = new Date();
    const { date, start, end } = dayBounds(now);
    const targetDate = req.query.date ?? tomorrowInJakarta(now);
    if (!validForecastDate(targetDate, now)) {
      return sendError(res, 422, 'VALIDATION_ERROR', 'Tanggal proyeksi harus valid dan paling jauh besok.');
    }
    const { ledger, materials } = await db.$transaction(async (tx) => ({
      ledger: await readLedger(tx, start, end),
      materials: await tx.material.findMany({ orderBy: { id: 'asc' } }),
    }), { isolationLevel: 'RepeatableRead' });

    const stock = { aman: 0, menipis: 0, habis: 0 };
    const criticalMaterials = [];
    const snapshot = materials.map(materialData);
    for (const data of snapshot) {
      stock[data.status]++;
      if (data.status !== 'aman') criticalMaterials.push(data);
    }

    const forecast = await readForecast(snapshot, { targetDate, now });
    return res.json({ status: 'success', forecast, data: {
      date,
      timezone: 'Asia/Jakarta',
      sales: {
        cash: rupiah(ledger.cash_today),
        qr: rupiah(ledger.qr_today),
        total: rupiah(ledger.cash_today + ledger.qr_today),
      },
      cash: { available: rupiah(ledger.available), withdrawn_today: rupiah(ledger.withdrawn_today) },
      stock,
      critical_materials: criticalMaterials,
    } });
  });

  app.get(withdrawalPath, requireGM, async (req, res) => {
    const { cursor, limit: requestedLimit } = req.query;
    const limit = requestedLimit === undefined ? 20 : Number(requestedLimit);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100 ||
        (requestedLimit !== undefined && typeof requestedLimit !== 'string') ||
        (cursor !== undefined && (typeof cursor !== 'string' || !uuid.test(cursor)))) {
      return sendError(res, 422, 'VALIDATION_ERROR', 'Filter riwayat penarikan tidak valid.');
    }
    const rows = await db.cashWithdrawal.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
      take: limit + 1,
    });
    const data = rows.slice(0, limit).map(withdrawalData);
    return res.json({ status: 'success', data, next_cursor: rows.length > limit ? data.at(-1).id : null });
  });

  app.post(withdrawalPath, requireGM, json, async (req, res) => {
    const body = req.body ?? {};
    const { client_request_id, amount } = body;
    if (typeof client_request_id !== 'string' || !uuid.test(client_request_id) ||
        !Number.isInteger(amount) || amount <= 0 || amount > maxAmount ||
        Object.keys(body).some((key) => !['client_request_id', 'amount'].includes(key))) {
      return sendError(res, 422, 'VALIDATION_ERROR', 'Masukkan nominal rupiah yang valid.');
    }
    const key = { actorId: res.locals.actorId, clientRequestId: client_request_id.toLowerCase() };
    const result = await recordWithdrawal(db, key, amount);
    if (result.status === 409) {
      return sendError(res, 409, 'CONFLICT', 'ID penarikan sudah dipakai untuk nominal berbeda.');
    }
    if (result.status === 422) {
      return res.status(422).json({ status: 'error', error: {
        code: 'CASH_BALANCE_INSUFFICIENT', message: 'Saldo tunai tidak cukup.',
        details: [{ available: rupiah(result.available) }],
      } });
    }
    if (result.status === 503) {
      return sendError(res, 503, 'CASH_BUSY', 'Penarikan sedang sibuk. Coba lagi dengan ID yang sama.');
    }
    return res.status(result.status).json({ status: 'success', data: withdrawalData(result.row) });
  });
}
