# ThreadKonveksi

Aplikasi mobile React Native + Expo (SDK 58, Expo Router) untuk forum pemesanan konveksi, diskusi vendor langsung (*Vendor Direct Chat*), serta diskusi pribadi & grup privat (*Private DM / Group Thread*).

## Arsitektur Modular

- `src/app/` — seluruh route & navigator berbasis **Expo Router** (`_layout.tsx` root Stack + Modal, `(tabs)/_layout.tsx` Bottom Tabs, serta route dinamis `thread/[id]`, `order/[id]`, `vendor/[id]`, `chat/[conversationId]`, `chat/new-private`, `chat/room-settings/[conversationId]`, `chat/share-thread`).
- `src/features/auth/` — manajemen sesi & akun (`AuthContext`, `authService`, `accessGuard` untuk isolasi akses lintas-akun dan verifikasi admin grup/blokir).
- `src/features/threads/` — repositori & konteks utas RFQ, penawaran, dan stepper produksi.
- `src/features/vendors/` — profil vendor terverifikasi, spesialisasi, portofolio, dan kartu vendor.
- `src/features/chat/` — repositori realtime-ready (`chatService`), `ChatContext`, komponen ruang percakapan Vendor Direct & Private DM/Group, lampiran gambar/dokumen, status pesan (`sending`/`sent`/`read`/`failed`), indikator mengetik, pencarian pesan, dan aksi cepat (`Minta Revisi`, `Konfirmasi Spesifikasi`).
- `src/shared/` — komponen UI generik (`ui/`), tema (`theme/`), utilitas format/sanitasi/validasi (`utils/`), konfigurasi environment (`config/env.ts`), serta kontrak repository (`api/contracts.ts`, `api/repositories.ts`).
- `src/types/` — definisi tipe TypeScript ketat untuk domain auth, thread, vendor, dan chat.
- `tests/` — unit test validasi payload, sanitasi input, dan guard akses percakapan.

## Konfigurasi Environment

Salin `.env.example` menjadi `.env` atau `.env.local`:

```bash
EXPO_PUBLIC_API_ADAPTER=mock
```

## Menjalankan & Verifikasi

```bash
npm install
npx expo start          # jalankan dev server (Expo Go)
npm run typecheck       # tsc --noEmit
npm run lint            # expo lint
npm test                # kompilasi & jalankan unit test keamanan/validasi
```
