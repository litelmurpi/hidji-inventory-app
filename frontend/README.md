# Hidji Coffee & Matcha Frontend

Frontend React, Vite, Tailwind CSS v4, dan React Router untuk alur login dan
fondasi aplikasi kasir/persediaan.

## Menjalankan aplikasi

```sh
npm install
npm run dev
```

Salin `.env.example` menjadi `.env` bila perlu mengubah alamat API.
`VITE_API_BASE_URL` secara default mengarah ke
`http://localhost:5000/api/v1`.

Login menggunakan `POST /auth/login`. Role `barista` diarahkan ke `/pos`, dan
role `gm` diarahkan ke `/dashboard`. Sesi disimpan di `localStorage` sebagai
`hidji_token` dan `hidji_user`.

Request `POST` ke `/sales` dan `/stock/closing` akan disimpan di IndexedDB bila
perangkat offline atau server tidak dapat dijangkau. Antrean dicoba kembali
saat browser kembali online.
