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

async function requestAI(aiService, endpoint, payload) {
  if (!aiService?.url || !aiService?.internalKey) return { failure: unavailable };

  const signal = AbortSignal.timeout(10_000);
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
        typeof result.fallback_used !== 'boolean') return { failure: unavailable };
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

export function registerAIRoutes(app, { db, requireGM, json, sendError, materialData, aiService }) {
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

  app.post('/api/v1/assistant/chat', requireGM, json, async (req, res) => {
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const length = [...text].length;
    if (!length || length > 1000) {
      return sendError(res, 422, 'VALIDATION_ERROR', 'Isi pertanyaan dengan 1 sampai 1.000 karakter.');
    }

    const stock = await loadStock();
    const snapshot = stock.map(({ id, name, unit, current_stock, minimum_stock, status }) => ({
      id, name, unit, current_stock, minimum_stock, status,
    }));
    return respond(res, '/v1/chat', { text, stock_snapshot: snapshot }, stock,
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

    const items = stock.map(({ id, name, unit, current_stock, minimum_stock, pack_size, supplier_id }) => ({
      id, name, unit, current_stock, minimum_stock,
      ...(pack_size > 0 && { pack_size }),
      supplier_id: supplier_id ?? 'SUPP-GENERAL',
      supplier_name: supplier_id ?? 'Supplier Hidji',
    }));
    return respond(res, '/v1/restock/advice', {
      date: jakartaDate.format(new Date()),
      items,
    }, stock, `Jumlah bahan: ${items.length}`);
  });
}
