# Kontrak checkout Cash dan QR untuk FE

**Status: tersedia di branch backend `feat/be-sales`.** Gunakan bentuk data yang sama saat beralih dari mock ke API.

## Dari keranjang ke riwayat

| Layar | Yang FE lakukan |
| --- | --- |
| Keranjang | Ambil harga dan kode varian dari `GET /api/v1/menus`. Hitung estimasi total saat Barista mengubah jumlah. |
| Pembayaran | Setelah metode dipilih, buat satu pesanan. Simpan ID pesanan untuk melanjutkan setelah reload. Gunakan total dan batas waktu dari respons server. |
| Cash | Masukkan rupiah yang diterima. Tampilkan kekurangan atau kembalian dari selisih nominal. Aktifkan konfirmasi saat uang cukup. |
| QR | Tampilkan total. Barista mengecek pembayaran pada QR kedai, lalu menekan **Konfirmasi pembayaran**. |
| Timer habis | Ambil ulang detail dari server. Jika statusnya `timeout`, arahkan ke detail riwayat. |
| Riwayat | Tampilkan **Berhasil**, **Gagal**, dan **Timeout**. Barista melihat pesanannya sendiri. GM melihat semua pesanan. |

## Endpoint

Semua endpoint memakai `Authorization: Bearer <jwt-token>`. Barista hanya dapat mengakses pesanan yang dibuat dengan akunnya. GM dapat melihat semua pesanan dan menangani konfirmasi QR setelah timeout.

| Method dan path | Request | Respons sukses |
| --- | --- | --- |
| `POST /api/v1/sales` | Keranjang, metode bayar, dan `client_request_id` | `201` pesanan `pending`, atau `200` untuk pengulangan yang sama |
| `GET /api/v1/sales/:id` | ID pesanan | `200` detail pesanan |
| `POST /api/v1/sales/:id/confirm` | Cash: `{"cash_received":50000}`. QR: `{}` setelah pembayaran dicek | `200` detail `succeeded` |
| `POST /api/v1/sales/:id/cancel` | `{}` | `200` detail `failed` dengan alasan `cancelled` |
| `POST /api/v1/sales/:id/confirm-late` | `{}` setelah pembayaran QR dicek | `200` detail `succeeded` jika stok cukup |
| `GET /api/v1/sales` | Opsional: `status=succeeded\|failed\|timeout`, `limit` (default 20, maksimal 100), dan `cursor` | `200` halaman riwayat dari terbaru |

Pembuatan pesanan:

```json
{
  "client_request_id": "550e8400-e29b-41d4-a716-446655440003",
  "payment_method": "qr",
  "items": [
    { "menu_id": "M09", "variant": "R", "qty": 1 },
    { "menu_id": "M09", "variant": "L", "qty": 1 }
  ]
}
```

Respons detail, termasuk hasil create, confirm, cancel, dan confirm-late:

```json
{
  "status": "success",
  "data": {
    "id": "9ec343b7-d13b-4e0e-881b-ae5b627db16b",
    "status": "pending",
    "reason": null,
    "payment_method": "qr",
    "total": 35000,
    "cash_received": null,
    "change": null,
    "created_at": "2026-12-03T09:15:00.000Z",
    "expires_at": "2026-12-03T09:20:00.000Z",
    "confirmed_at": null,
    "confirmed_after_timeout": false,
    "review_required": false,
    "items": [
      { "menu_id": "M09", "variant": "R", "qty": 1, "unit_price": 15000 },
      { "menu_id": "M09", "variant": "L", "qty": 1, "unit_price": 20000 }
    ]
  },
  "server_time": "2026-12-03T09:15:00.000Z"
}
```

Riwayat memakai `{"status":"success","data":[...],"next_cursor":null,"server_time":"..."}`.
Item riwayat memakai bentuk detail yang sama. Gunakan `next_cursor` untuk halaman berikutnya. Tanpa filter, riwayat mengembalikan ketiga status akhir.

## Aturan status dan stok

| Status API | Label UI | Dampak |
| --- | --- | --- |
| `pending` | Menunggu pembayaran | BOM mengurangi stok yang tersedia untuk pesanan lain. Pemasukan belum dicatat. |
| `succeeded` | Berhasil | Pembayaran dicatat dan stok dipotong sekali dalam transaksi database yang sama. |
| `failed` | Gagal | Reservasi dilepas. Untuk `reason: "cancelled"`, tampilkan **Dibatalkan kasir**. |
| `timeout` | Timeout | Reservasi dilepas setelah batas waktu server. QR bisa dikonfirmasi ulang dari detail riwayat. |

Backend menghitung harga dan menyimpan snapshot harga serta BOM saat pesanan dibuat. Semua nominal memakai rupiah bulat. Konfirmasi Cash menyimpan uang yang diterima dan kembalian. Konfirmasi QR memakai total pesanan dan membiarkan kedua field Cash bernilai `null`.

Rancangan ini memakai **5 menit untuk QR dan Cash** agar pesanan yang ditinggal melepas stok. FE menghitung hitung mundur dari selisih `expires_at` dan `server_time`, lalu meminta detail saat timer habis. Respons server menentukan status akhir, termasuk jika konfirmasi dan timeout terjadi bersamaan.

Pesanan QR `timeout` bisa dikonfirmasi oleh Barista pemilik pesanan atau GM. Server mengecek ulang stok dari snapshot BOM. Jika cukup, status menjadi `succeeded` dan `confirmed_after_timeout` menjadi `true`. Jika stok kurang, status tetap `timeout`, `review_required` menjadi `true`, dan detail menampilkan **Pembayaran diterima, stok kurang** kepada GM. Pemasukan penjualan dan stok baru berubah setelah konfirmasi berhasil. Setelah ditangani, GM bisa mencoba lagi lewat aksi yang sama.

## Error, retry, dan mock

Gunakan format error di [kontrak API utama](api-contract.md). Untuk kode berikut, FE dapat memproses:

| HTTP dan kode | Tindakan FE |
| --- | --- |
| `401 UNAUTHORIZED` | Minta pengguna masuk ulang. |
| `403 FORBIDDEN` | Tampilkan bahwa akun tidak punya izin. |
| `404 NOT_FOUND` | Tampilkan bahwa pesanan tidak ditemukan, termasuk ketika milik Barista lain. |
| `422 CASH_INSUFFICIENT` | Tampilkan kekurangan dari `error.details[0].shortfall` dan pertahankan pesanan aktif. |
| `422 MENU_UNAVAILABLE` | Minta kasir mengubah keranjang. `error.details[0]` memuat item yang ditolak. |
| `409 STOCK_UNAVAILABLE` | Saat membuat pesanan, arahkan kembali ke keranjang. Saat konfirmasi QR terlambat, ambil ulang detail untuk melihat penanda tinjauan GM. |
| `409 SALE_TIMEOUT` atau `409 INVALID_SALE_STATE` | Ambil ulang detail dan tampilkan aksi yang masih tersedia sesuai status terbaru. |
| `409 CONFLICT` | ID pembuatan sudah dipakai untuk payload berbeda. Pulihkan pesanan sebelumnya sebelum melanjutkan. |
| `503 CHECKOUT_BUSY` | Coba lagi dengan ID pesanan atau UUID pembuatan yang sama. |

Simpan UUID yang sama saat mengulang pembuatan pesanan yang sama. Jika respons konfirmasi atau pembatalan hilang, ambil detail pesanan sebelum mengulang. Saat offline, tampilkan status terakhir yang diketahui dan tunggu koneksi untuk memeriksa hasil. Pengulangan aksi yang sama pada pesanan yang sudah diproses mengembalikan hasilnya tanpa menggandakan pemasukan atau pemotongan stok.

Untuk mock, siapkan satu contoh keranjang Cash dengan uang kurang, satu QR berhasil, satu batal, satu timeout yang berhasil dikonfirmasi setelah pembayaran dicek, dan satu timeout QR yang perlu ditinjau GM karena stok kurang.

Resep berstatus draft dapat dicoba di lingkungan development. Production
memerlukan resep terverifikasi. Add-on oat milk dan free lactose milk
masih menunggu aturan substitusi susu.
