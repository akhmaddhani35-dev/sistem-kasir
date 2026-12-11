# Panduan Setup & Deploy — CEO Najwa

Aplikasi **CEO Najwa (Absensi & Gaji Mingguan)** siap dijalankan lokal maupun di-deploy ke Vercel dalam 3 langkah singkat:

---

## Langkah 1 — Isi Variabel Firebase di `.env.local`

1. Buka [Firebase Console](https://console.firebase.google.com/) dan pilih proyek Anda (atau buat proyek baru + aktifkan **Cloud Firestore**).
2. Masuk ke **Project Settings → General → Your apps (Web)** lalu salin konfigurasi Firebase.
3. Salin `.env.local.example` menjadi `.env.local` (jika belum ada) dan isi ke-6 variabel berikut:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

Jalankan lokal untuk uji coba:

```bash
npm install
npm run dev
```

---

## Langkah 2 — Publish `firestore.rules` ke Firebase Console

1. Buka **Firebase Console → Firestore Database → Rules**.
2. Salin seluruh isi file `firestore.rules` di root proyek ini lalu tempel ke editor Rules.
3. Klik **Publish**.

Koleksi `settings/payroll_rules` dan `current_week/active` akan terinisialisasi otomatis saat aplikasi pertama kali dibuka.

---

## Langkah 3 — Deploy ke Vercel & Pasang di Layar Utama HP (PWA)

1. Push proyek ini ke repository GitHub Anda.
2. Buka [Vercel](https://vercel.com/) → **Add New Project** → pilih repository GitHub tersebut.
3. Pada bagian **Environment Variables**, masukkan ke-6 variabel `NEXT_PUBLIC_FIREBASE_*` yang sama seperti di Langkah 1.
4. Klik **Deploy** dan tunggu hingga build selesai.
5. Buka URL aplikasi di HP:
   - **Android (Chrome):** ketuk menu titik tiga (`⋮`) → **Tambahkan ke layar utama / Install app**.
   - **iPhone (Safari):** ketuk tombol **Share** (`↑`) → **Add to Home Screen**.

Aplikasi akan tampil layar penuh (standalone) persis seperti aplikasi mobile native dan siap dipakai setiap hari oleh HRD!

