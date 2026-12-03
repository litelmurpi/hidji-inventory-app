import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const rawBaseUrl = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '');

// Pastikan seluruh request mengarah ke prefix /api/v1 sesuai kontrak v1.0
const apiBaseUrl = rawBaseUrl.endsWith('/v1') ? rawBaseUrl : `${rawBaseUrl}/v1`;

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// 1. Sisipkan Bearer JWT otomatis di semua endpoint kecuali /auth/login dan /auth/register
apiClient.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().token;
    const isPublicAuth =
      config.url?.includes('/auth/login') ||
      config.url?.includes('/auth/register');
    if (token && !isPublicAuth) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 2. Normalisasi respons error sesuai format standar API Contract v1.0
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status || 0;
    const payload = error.response?.data;

    // Bersihkan sesi jika token tidak valid atau kedaluwarsa (401 UNAUTHORIZED)
    if (status === 401 && !error.config?.url?.includes('/auth/login')) {
      useAuthStore.getState().logout();
    }

    const fallbackMessages = {
      400: 'Format permintaan tidak lengkap atau tidak valid.',
      401: 'Sesi Anda telah berakhir. Silakan login kembali.',
      403: 'Anda tidak memiliki izin untuk mengakses fitur ini.',
      404: 'Data bahan, menu, atau supplier tidak ditemukan.',
      409: 'Data stok baru saja diperbarui pengguna lain. Muat ulang data terbaru sebelum menyimpan.',
      422: 'Periksa kembali nilai input Anda (tidak boleh kosong atau negatif).',
      429: 'Batas permintaan atau kuota AI tercapai. Silakan coba lagi beberapa saat.',
      503: 'Layanan AI sedang tidak dapat dihubungi. Data stok tetap dapat digunakan.',
      504: 'Waktu tunggu layanan AI habis. Silakan coba lagi beberapa saat.',
    };

    const navigatorOffline =
      typeof navigator !== 'undefined' && navigator.onLine === false;
    const isOffline =
      !error.response && (error.code === 'ERR_NETWORK' || navigatorOffline);

    const normalizedError = {
      httpStatus: status,
      code:
        payload?.error?.code ||
        (isOffline ? 'NETWORK_ERROR' : 'UNKNOWN_ERROR'),
      message:
        payload?.error?.message ||
        fallbackMessages[status] ||
        (isOffline
          ? 'Koneksi internet terputus. Data akan disimpan ke antrean offline.'
          : 'Terjadi kesalahan saat menghubungi server.'),
      details: payload?.error?.details || [],
      isOffline,
    };

    return Promise.reject(normalizedError);
  }
);
