import { requestAI } from './ai-routes.js';

const dayMs = 86_400_000;
const jakartaDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' });

export function tomorrowInJakarta(now = new Date()) {
  return jakartaDate.format(new Date(now.getTime() + dayMs));
}

export function validForecastDate(date, now) {
  if (typeof date !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(date) ||
      date > tomorrowInJakarta(now)) return false;
  const parsed = new Date(date);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

export function createForecastReader({ db, aiService }) {
  return async function readForecast(stock, { targetDate, now = new Date() } = {}) {
    if (!stock.length || !aiService?.internalKey) return null;
    targetDate ??= tomorrowInJakarta(now);
    const target = new Date(targetDate + 'T00:00:00+07:00');
    const start = new Date(target.getTime() - 14 * dayMs);
    const end = new Date(Math.min(target.getTime(), now.getTime()));
    const rows = await db.$queryRaw`
      SELECT m.material_id, to_char(s.confirmed_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS date,
             SUM(-m.quantity) AS used_qty
      FROM sales s
      JOIN stock_mutations m ON m.sale_id = s.id AND m.type = 'sale'
      WHERE s.status = 'succeeded' AND s.confirmed_at >= ${start} AND s.confirmed_at < ${end}
      GROUP BY m.material_id, date
      ORDER BY date
    `;
    const dates = new Set();
    const usage = new Map();
    for (const { material_id, date, used_qty } of rows) {
      dates.add(date);
      if (!usage.has(material_id)) usage.set(material_id, new Map());
      usage.get(material_id).set(date, Number(used_qty));
    }
    const materials = stock.filter(({ id }) => usage.has(id)).map(({ id, unit }) => {
      const daily = usage.get(id);
      return {
        material_id: id,
        unit,
        history: Array.from(dates, (date) => ({ date, used_qty: daily.get(date) ?? 0 })),
      };
    });
    if (!materials.length) return null;

    const { result } = await requestAI(aiService, '/v1/forecast/daily', {
      target_date: targetDate,
      materials,
      allow_partial: true,
    }, 3_000);
    if (!result || result.target_date !== targetDate || !Array.isArray(result.predictions)) return null;

    const byId = new Map(materials.map((item) => [item.material_id, item]));
    const names = new Map(stock.map(({ id, name }) => [id, name]));
    const predictions = result.predictions.flatMap((prediction) => {
      if (!prediction || typeof prediction !== 'object') return [];
      const { material_id, unit, forecast_next_day, baseline_ma7 } = prediction;
      const input = byId.get(material_id);
      if (!input || unit !== input.unit || !Number.isFinite(forecast_next_day) || forecast_next_day < 0 ||
          !Number.isFinite(baseline_ma7) || baseline_ma7 < 0) return [];
      return [{ material_id, unit, forecast_next_day, baseline_ma7,
        name: names.get(material_id), history: input.history }];
    });
    return { ...result, predictions };
  };
}
