import { schemas, validateBody } from './request-validation.js';

const jakartaDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' });
const unavailable = {
  status: 503,
  code: 'AI_SERVICE_UNAVAILABLE',
  message: 'Layanan AI sedang tidak dapat dihubungi. Data stok tetap tersedia.',
};
const timeout = {
  status: 504,
  code: 'UPSTREAM_TIMEOUT',
  message: 'Waktu tunggu layanan AI habis. Coba lagi beberapa saat.',
};

export async function requestAI(aiService, endpoint, payload, timeoutMs = 10_000) {
  if (!aiService?.url || !aiService?.internalKey) return { failure: unavailable };

  const signal = AbortSignal.timeout(timeoutMs);
  try {
    const response = await fetch(new URL(endpoint, aiService.url), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Internal-Key': aiService.internalKey },
      redirect: 'error',
      signal,
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      await response.body?.cancel();
      return { failure: response.status === 504 ? timeout : unavailable };
    }

    const result = await response.json();
    if (result?.status !== 'success' || typeof result.model_version !== 'string' ||
        (endpoint !== '/v1/forecast/daily' && typeof result.fallback_used !== 'boolean')) return { failure: unavailable };
    if (endpoint === '/v1/chat' && (typeof result.answer !== 'string' ||
        !Array.isArray(result.sources) || !Array.isArray(result.actions))) {
      return { failure: unavailable };
    }
    if (endpoint === '/v1/restock/advice') {
      if (!Array.isArray(result.items) || !Array.isArray(result.drafts)) return { failure: unavailable };
      const suppliers = new Map(payload.items.map(({ id, supplier_id, supplier_name }) => [
        id, { supplier_id, supplier_name },
      ]));
      result.items = result.items.map((item) => ({ ...item, ...suppliers.get(item.id) }));
    }
    return { result };
  } catch {
    return { failure: signal.aborted ? timeout : unavailable };
  }
}

function summarizeOutput(endpoint, result, failure, payload) {
  if (failure) return { error_code: failure.code };
  if (endpoint === '/v1/chat') {
    return { answer_excerpt: [...result.answer].slice(0, 500).join('') };
  }

  const units = new Map(payload.items.map(({ id, unit }) => [id, unit]));
  const recommended = result.items.filter(({ id, recommended_qty }) =>
    units.has(id) && Number.isSafeInteger(recommended_qty) && recommended_qty > 0);
  return {
    recommended_item_count: recommended.length,
    items: recommended.slice(0, 100).map(({ id, recommended_qty }) => ({
      id, recommended_qty, unit: units.get(id),
    })),
  };
}

export function registerAIRoutes(app, { db, requireGM, json, sendError, materialData, aiService, readForecast }) {
  async function loadStock() {
    const rows = await db.material.findMany({ orderBy: { id: 'asc' } });
    return rows.map(materialData);
  }

  async function respond(res, endpoint, payload, stock, inputSummary) {
    const begin = performance.now();
    const { result, failure } = await requestAI(aiService, endpoint, payload);
    await db.inferenceLog.create({
      data: {
        userId: res.locals.actorId,
        endpoint,
        inputSummary,
        outputSummary: summarizeOutput(endpoint, result, failure, payload),
        detectedIntent: result?.intent ?? null,
        confidence: result?.confidence ?? null,
        modelVersion: result?.model_version ?? null,
        fallbackUsed: failure != null || result?.fallback_used === true,
        latencyMs: Math.round(performance.now() - begin),
      },
    });

    if (failure) {
      return res.status(failure.status).json({
        status: 'error',
        error: { code: failure.code, message: failure.message, details: [] },
        fallback_used: true,
        data: { materials: stock },
      });
    }
    return res.json(result);
  }

  app.post('/api/v1/assistant/chat', requireGM, json,
    validateBody(schemas.chat, sendError, 'Isi pertanyaan dengan 1 sampai 1.000 karakter.'), async (req, res) => {
    const text = req.body.text.trim();
    const length = [...text].length;

    const stock = await loadStock();
    const snapshot = stock.map(({ id, name, unit, current_stock, minimum_stock, status }) => ({
      id, name, unit, current_stock, minimum_stock, status,
    }));
    const forecast = await readForecast(stock);
    return respond(res, '/v1/chat', {
      text,
      stock_snapshot: snapshot,
      forecast: forecast?.predictions.map(({ material_id, forecast_next_day, unit }) => ({
        id: material_id, forecast_next_day, unit,
      })) ?? [],
    }, stock,
      `Panjang pertanyaan: ${length} karakter`);
  });

  app.get('/api/v1/restock/recommendations', requireGM, async (_req, res) => {
    const stock = await loadStock();
    if (!stock.length) {
      return res.json({
        status: 'success',
        summary: 'Belum ada bahan baku untuk dianalisis.',
        items: [],
        drafts: [],
        fallback_used: false,
        fallback_reason: null,
        model_version: null,
      });
    }

    const now = new Date();
    const forecast = await readForecast(stock, { now });
    const byId = new Map(forecast?.predictions.map(({ material_id, forecast_next_day }) => [
      material_id, forecast_next_day,
    ]));
    const items = stock.map(({ id, name, unit, current_stock, minimum_stock, pack_size, supplier_id }) => ({
      id, name, unit, current_stock, minimum_stock,
      ...(byId.has(id) && { forecast_next_day: byId.get(id) }),
      ...(pack_size > 0 && { pack_size }),
      supplier_id: supplier_id ?? 'SUPP-GENERAL',
      supplier_name: supplier_id ?? 'Supplier Hidji',
    }));
    return respond(res, '/v1/restock/advice', {
      date: jakartaDate.format(now),
      items,
    }, stock, `Jumlah bahan: ${items.length}`);
  });
}
