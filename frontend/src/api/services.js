import { apiClient } from './client';
import { getStockStatus } from '../utils/stockStatus';
import {
  MOCK_AUTH_SESSIONS,
  MOCK_INITIAL_ACCOUNTS,
  MOCK_MATERIALS,
  MOCK_RESTOCK_RECOMMENDATIONS,
  buildMockChatReply,
  buildMockDashboardSummary,
} from './mockData';
import {
  enqueueMutation,
  generateClientRequestId,
  syncPendingMutations,
} from '../offline/queueDb';

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
const MOCK_ACCOUNTS_STORAGE_KEY = 'hidji-mock-accounts-v1';
const USERNAME_PATTERN = /^[a-z0-9._-]{3,64}$/i;

function delay(ms = 250) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getUtf8ByteLength(value = '') {
  return new TextEncoder().encode(String(value)).length;
}

function loadMockAccounts() {
  try {
    const raw = localStorage.getItem(MOCK_ACCOUNTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Abaikan jika storage corrupt/tidak tersedia
  }
  const seeded = MOCK_INITIAL_ACCOUNTS.map((acc) => ({ ...acc }));
  saveMockAccounts(seeded);
  return seeded;
}

function saveMockAccounts(accounts) {
  try {
    localStorage.setItem(MOCK_ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    // Abaikan jika localStorage penuh/diblokir
  }
}

export function isMockMode() {
  return USE_MOCK;
}

export async function loginRequest({ username, password }) {
  const trimmedUsername = String(username || '').trim();

  if (!trimmedUsername || !password) {
    throw {
      httpStatus: 400,
      code: 'BAD_REQUEST',
      message: 'Username dan password wajib diisi.',
      details: [],
    };
  }

  if (USE_MOCK) {
    await delay(200);
    const normalized = trimmedUsername.toLowerCase();
    const accounts = loadMockAccounts();
    const matched = accounts.find(
      (acc) => acc.username.toLowerCase() === normalized
    );

    if (matched) {
      if (matched.status === 'pending') {
        throw {
          httpStatus: 403,
          code: 'ACCOUNT_PENDING',
          message: 'Akun menunggu persetujuan GM.',
          details: [],
        };
      }
      if (matched.status === 'rejected') {
        throw {
          httpStatus: 403,
          code: 'ACCOUNT_REJECTED',
          message: 'Pendaftaran akun ditolak.',
          details: [],
        };
      }

      const baseSession =
        matched.role === 'gm'
          ? MOCK_AUTH_SESSIONS.gm
          : MOCK_AUTH_SESSIONS.barista;

      return {
        token: baseSession.token,
        role: matched.role,
        user: {
          id: matched.id,
          username: matched.username,
          name: matched.name || matched.username,
          role: matched.role,
        },
      };
    }

    const isGmUser = normalized === 'masyasa' || normalized.startsWith('gm');
    const session = isGmUser
      ? MOCK_AUTH_SESSIONS.gm
      : MOCK_AUTH_SESSIONS.barista;

    return {
      token: session.token,
      role: session.user.role,
      user: {
        ...session.user,
        username: trimmedUsername,
      },
    };
  }

  const { data } = await apiClient.post('/auth/login', {
    username: trimmedUsername,
    password,
  });

  // Backend /auth/login mengembalikan { token, role }
  return {
    token: data.token,
    role: data.role,
    user: data.user || {
      id: null,
      username: trimmedUsername,
      name: trimmedUsername,
      role: data.role,
    },
  };
}

export async function registerBaristaRequest({ username, password }) {
  const trimmedUsername = String(username || '').trim();
  const rawPassword = String(password || '');

  if (!trimmedUsername || !rawPassword) {
    throw {
      httpStatus: 400,
      code: 'BAD_REQUEST',
      message: 'Username dan kata sandi wajib diisi.',
      details: [],
    };
  }

  if (
    !USERNAME_PATTERN.test(trimmedUsername) ||
    rawPassword.length < 12 ||
    getUtf8ByteLength(rawPassword) > 72
  ) {
    throw {
      httpStatus: 422,
      code: 'VALIDATION_ERROR',
      message:
        'Username harus 3-64 karakter (huruf, angka, ., _, -) dan kata sandi 12-72 karakter.',
      details: [],
    };
  }

  if (USE_MOCK) {
    await delay(220);
    const accounts = loadMockAccounts();
    const exists = accounts.some(
      (acc) => acc.username.toLowerCase() === trimmedUsername.toLowerCase()
    );
    if (exists) {
      throw {
        httpStatus: 409,
        code: 'CONFLICT',
        message: 'Username sudah digunakan.',
        details: [],
      };
    }

    const created = {
      id: generateClientRequestId(),
      username: trimmedUsername,
      name: trimmedUsername,
      role: 'barista',
      status: 'pending',
      reviewedAt: null,
    };

    saveMockAccounts([...accounts, created]);
    return created;
  }

  // Backend /auth/register hanya menerima tepat field { username, password }
  const { data } = await apiClient.post('/auth/register', {
    username: trimmedUsername,
    password: rawPassword,
  });
  return data?.data || data;
}

export async function getUsers() {
  if (USE_MOCK) {
    await delay(180);
    const accounts = loadMockAccounts();
    const statusOrder = { pending: 0, approved: 1, rejected: 2 };
    return [...accounts].sort((a, b) => {
      const orderDiff = (statusOrder[a.status] ?? 9) - (statusOrder[b.status] ?? 9);
      return orderDiff !== 0
        ? orderDiff
        : a.username.localeCompare(b.username);
    });
  }

  const { data } = await apiClient.get('/users');
  return Array.isArray(data) ? data : data?.data || [];
}

export async function updateUserApproval(userId, status) {
  if (!['approved', 'rejected'].includes(status)) {
    throw {
      httpStatus: 422,
      code: 'VALIDATION_ERROR',
      message: 'Pilih setujui atau tolak.',
      details: [],
    };
  }

  if (USE_MOCK) {
    await delay(200);
    const accounts = loadMockAccounts();
    const target = accounts.find((acc) => acc.id === userId);
    if (!target) {
      throw {
        httpStatus: 404,
        code: 'NOT_FOUND',
        message: 'Akun tidak ditemukan.',
        details: [],
      };
    }
    if (target.role !== 'barista') {
      throw {
        httpStatus: 409,
        code: 'CONFLICT',
        message: 'Pengajuan ini sudah diputuskan atau tidak dapat diubah.',
        details: [],
      };
    }
    if (target.status !== 'pending' && target.status !== status) {
      throw {
        httpStatus: 409,
        code: 'CONFLICT',
        message: 'Pengajuan ini sudah diputuskan atau tidak dapat diubah.',
        details: [],
      };
    }

    const updated = {
      ...target,
      status,
      reviewedAt: target.reviewedAt || new Date().toISOString(),
    };
    saveMockAccounts(
      accounts.map((acc) => (acc.id === userId ? updated : acc))
    );
    return updated;
  }

  const { data } = await apiClient.patch(`/users/${userId}/approval`, { status });
  return data?.data || data;
}

const MOCK_MATERIALS_STORAGE_KEY = 'hidji-mock-materials-v1';

function loadMockMaterials() {
  try {
    const raw = localStorage.getItem(MOCK_MATERIALS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback ke data awal
  }
  const seeded = MOCK_MATERIALS.map((item) => ({
    ...item,
    has_movements: true,
  }));
  localStorage.setItem(MOCK_MATERIALS_STORAGE_KEY, JSON.stringify(seeded));
  return seeded;
}

function saveMockMaterials(materials) {
  localStorage.setItem(MOCK_MATERIALS_STORAGE_KEY, JSON.stringify(materials));
}

export async function getMaterials(params = {}) {
  if (USE_MOCK) {
    await delay(180);
    const search = String(params.search || '').trim().toLowerCase();
    const statusFilter = String(params.status || '').trim().toLowerCase();
    const categoryFilter = String(params.category || '').trim().toLowerCase();
    const catalog = loadMockMaterials();

    return catalog.filter((item) => {
      const status = item.status || getStockStatus(item.current_stock, item.minimum_stock);
      const matchesStatus = !statusFilter || statusFilter === 'all' || status === statusFilter;
      const matchesCategory =
        !categoryFilter ||
        categoryFilter === 'all' ||
        String(item.category || '').toLowerCase() === categoryFilter;
      const matchesSearch =
        !search ||
        item.name.toLowerCase().includes(search) ||
        item.id.toLowerCase().includes(search) ||
        String(item.category || '').toLowerCase().includes(search) ||
        String(item.supplier_name || '').toLowerCase().includes(search);
      return matchesStatus && matchesCategory && matchesSearch;
    });
  }

  const { data } = await apiClient.get('/materials', { params });
  return Array.isArray(data) ? data : data?.items || data?.materials || [];
}

export async function createMaterial(payload = {}) {
  const name = String(payload.name || '').trim();
  const unit = String(payload.unit || '').trim();
  const category = String(payload.category || 'Lainnya').trim() || 'Lainnya';
  const minimumStock = Number(payload.minimum_stock ?? 0);
  const currentStock = Number(payload.current_stock ?? 0);
  const packSize = payload.pack_size !== '' && payload.pack_size != null ? Number(payload.pack_size) : null;
  const supplierName = String(payload.supplier_name || '').trim();
  const requestedCode = String(payload.id || payload.code || '').trim().toUpperCase();

  if (!name) throw new Error('Nama bahan wajib diisi.');
  if (!unit) throw new Error('Satuan baku wajib diisi.');
  if (!Number.isFinite(minimumStock) || minimumStock < 0) {
    throw new Error('Batas minimum stok harus berupa angka 0 atau lebih.');
  }
  if (!Number.isFinite(currentStock) || currentStock < 0) {
    throw new Error('Stok awal harus berupa angka 0 atau lebih.');
  }

  if (USE_MOCK) {
    await delay(180);
    const catalog = loadMockMaterials();
    const duplicateName = catalog.find(
      (item) => item.name.trim().toLowerCase() === name.toLowerCase()
    );
    if (duplicateName) {
      throw new Error(`Bahan "${name}" sudah terdaftar di katalog.`);
    }

    const generatedId =
      requestedCode ||
      `${category.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'BHN')}${String(
        catalog.length + 1
      ).padStart(2, '0')}`;

    if (catalog.some((item) => item.id.toLowerCase() === generatedId.toLowerCase())) {
      throw new Error(`Kode bahan "${generatedId}" sudah digunakan.`);
    }

    const created = {
      id: generatedId,
      name,
      category,
      unit,
      minimum_stock: minimumStock,
      current_stock: currentStock,
      pack_size: packSize,
      supplier_name: supplierName || '-',
      status: getStockStatus(currentStock, minimumStock),
      updated_at: new Date().toISOString(),
      has_movements: false,
    };

    saveMockMaterials([created, ...catalog]);
    return created;
  }

  const { data } = await apiClient.post('/materials', {
    ...payload,
    name,
    unit,
    category,
    minimum_stock: minimumStock,
    current_stock: currentStock,
    pack_size: packSize,
    supplier_name: supplierName,
  });
  return data?.data || data?.material || data;
}

export async function updateMaterial(id, payload = {}) {
  const name = String(payload.name || '').trim();
  const unit = String(payload.unit || '').trim();
  const category = String(payload.category || 'Lainnya').trim() || 'Lainnya';
  const minimumStock = Number(payload.minimum_stock ?? 0);
  const currentStock =
    payload.current_stock !== undefined ? Number(payload.current_stock) : undefined;
  const packSize = payload.pack_size !== '' && payload.pack_size != null ? Number(payload.pack_size) : null;
  const supplierName = String(payload.supplier_name || '').trim();

  if (!name) throw new Error('Nama bahan wajib diisi.');
  if (!unit) throw new Error('Satuan baku wajib diisi.');
  if (!Number.isFinite(minimumStock) || minimumStock < 0) {
    throw new Error('Batas minimum stok harus berupa angka 0 atau lebih.');
  }

  if (USE_MOCK) {
    await delay(180);
    const catalog = loadMockMaterials();
    const index = catalog.findIndex((item) => item.id === id);
    if (index === -1) throw new Error('Bahan tidak ditemukan.');

    const duplicateName = catalog.find(
      (item) => item.id !== id && item.name.trim().toLowerCase() === name.toLowerCase()
    );
    if (duplicateName) {
      throw new Error(`Nama bahan "${name}" sudah digunakan item lain.`);
    }

    const prev = catalog[index];
    const nextStock =
      currentStock !== undefined && Number.isFinite(currentStock)
        ? currentStock
        : prev.current_stock;

    const updated = {
      ...prev,
      name,
      category,
      unit,
      minimum_stock: minimumStock,
      current_stock: nextStock,
      pack_size: packSize,
      supplier_name: supplierName || '-',
      status: getStockStatus(nextStock, minimumStock),
      updated_at: new Date().toISOString(),
    };

    const nextCatalog = catalog.map((item) => (item.id === id ? updated : item));
    saveMockMaterials(nextCatalog);
    return updated;
  }

  const { data } = await apiClient.patch(`/materials/${encodeURIComponent(id)}`, {
    ...payload,
    name,
    unit,
    category,
    minimum_stock: minimumStock,
    pack_size: packSize,
    supplier_name: supplierName,
  });
  return data?.data || data?.material || data;
}

export async function deleteMaterial(id) {
  if (USE_MOCK) {
    await delay(180);
    const catalog = loadMockMaterials();
    const target = catalog.find((item) => item.id === id);
    if (!target) throw new Error('Bahan tidak ditemukan.');
    if (target.has_movements) {
      throw new Error(
        `Bahan "${target.name}" sudah memiliki riwayat mutasi stok sehingga tidak dapat dihapus.`
      );
    }
    saveMockMaterials(catalog.filter((item) => item.id !== id));
    return { deleted: true, id };
  }

  const { data } = await apiClient.delete(`/materials/${encodeURIComponent(id)}`);
  return data;
}

export async function getMenus() {
  if (USE_MOCK) {
    await delay(150);
    return [];
  }
  const { data } = await apiClient.get('/menus');
  return Array.isArray(data) ? data : data?.menus || data?.items || [];
}

export async function getDashboardSummary(params = {}) {
  if (USE_MOCK) {
    await delay(220);
    return buildMockDashboardSummary(params);
  }

  const { data } = await apiClient.get('/dashboard/summary', { params });
  return data;
}

export async function getRestockRecommendations(params = {}) {
  if (USE_MOCK) {
    await delay(280);
    if (params.simulateEmpty) {
      return {
        status: 'success',
        summary: 'Semua bahan baku berada pada level aman di atas batas minimum.',
        items: [],
        drafts: [],
        fallback_used: false,
        fallback_reason: null,
        model_version: 'gemini-2.5-flash',
      };
    }
    if (params.simulateFallback) {
      return {
        ...MOCK_RESTOCK_RECOMMENDATIONS,
        fallback_used: true,
        fallback_reason: 'llm_quota_exceeded',
        model_version: 'local-template-v1.0',
      };
    }
    return MOCK_RESTOCK_RECOMMENDATIONS;
  }

  const { data } = await apiClient.get('/restock/recommendations', { params });
  return data;
}

export async function postAssistantChat({ text }) {
  const trimmedText = String(text || '').trim();
  if (!trimmedText) {
    throw {
      httpStatus: 422,
      code: 'VALIDATION_ERROR',
      message: 'Pertanyaan tidak boleh kosong.',
      details: [],
    };
  }

  if (USE_MOCK) {
    await delay(260);
    return buildMockChatReply(trimmedText);
  }

  const { data } = await apiClient.post('/assistant/chat', { text: trimmedText });
  return data;
}

export async function getStockMutations(params = {}) {
  if (USE_MOCK) {
    await delay(180);
    return [];
  }
  const { data } = await apiClient.get('/stock/mutations', { params });
  return Array.isArray(data) ? data : data?.mutations || data?.items || [];
}

async function sendIdempotentMutation(endpoint, payload) {
  const enrichedPayload = {
    ...payload,
    client_request_id: payload?.client_request_id || generateClientRequestId(),
  };

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    const queuedEntry = await enqueueMutation({
      endpoint,
      method: 'POST',
      payload: enrichedPayload,
    });
    return {
      status: 'queued',
      queued: true,
      client_request_id: queuedEntry.client_request_id,
    };
  }

  if (USE_MOCK) {
    await delay(200);
    return {
      status: 'success',
      queued: false,
      client_request_id: enrichedPayload.client_request_id,
      payload: enrichedPayload,
    };
  }

  try {
    const { data } = await apiClient.post(endpoint, enrichedPayload);
    return { ...data, queued: false };
  } catch (error) {
    if (error?.isOffline) {
      const queuedEntry = await enqueueMutation({
        endpoint,
        method: 'POST',
        payload: enrichedPayload,
      });
      return {
        status: 'queued',
        queued: true,
        client_request_id: queuedEntry.client_request_id,
      };
    }
    throw error;
  }
}

export async function postSales(payload) {
  return sendIdempotentMutation('/sales', payload);
}

export async function postStockClosing(payload) {
  return sendIdempotentMutation('/stock/closing', payload);
}

export async function syncOfflineQueue() {
  return syncPendingMutations(apiClient, { useMock: USE_MOCK });
}
