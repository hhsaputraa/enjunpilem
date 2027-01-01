# Shared Films Clean Redesign — Design Specification

## 1. Tujuan & Masalah yang Diselesaikan

Halaman **Shared Films** (`/shared-films`) di Desktop ([src/pages/SharedFilms.tsx](../../../src/pages/SharedFilms.tsx)) dan Mobile ([src/components/mobile/pages/MobileSharedFilms.tsx](../../../src/components/mobile/pages/MobileSharedFilms.tsx)) saat ini memiliki beberapa masalah UX dan visual ("AI slop"):

1. **Hero banner terlalu besar (`h-[450px]` desktop, `pt-20 pb-12` mobile)** dengan teks marketing generik (*"Community Hub — Discover Together"*) yang mendorong daftar koleksi ke bawah fold.
2. **Elemen sosial palsu/mati**: angka likes (`24`/`12`), komentar (`8`/`3`), views (`1.2k`), tombol share yang tidak punya handler, dan label waktu statis (`"Recently Shared"` / `"Baru saja"`).
3. **Kartu sulit dipahami sekilas**: 3 poster miring bertumpuk dengan blur background berlebih dan hover overlay gelap yang justru menutupi poster; jumlah film, kategori (Film/Serial), rating rata-rata, dan cuplikan isi koleksi tidak terlihat.
4. **Discovery lemah**: pencarian hanya mengecek nama koleksi/deskripsi/username (belum mencari judul film di dalam koleksi), tidak ada filter/sort cepat, belum ada URL deep-link koleksi (`?collection=<id>`), bahasa Desktop (EN) dan Mobile (ID) belum seragam, serta belum ada entry point yang mudah dijangkau di Mobile.

### Target Pengalaman Pengguna ("Langsung Match & Gampang Paham")
- Begitu pengguna membuka menu **Shared Films**, daftar koleksi komunitas **langsung tampil di viewport pertama** tanpa hero berlebihan.
- Setiap kartu langsung menjelaskan isi koleksi dalam < 2 detik: **poster mosaic rapi (1–4 poster)**, **judul**, **jumlah item & komposisi Film/Serial**, **rata-rata rating riil**, **deskripsi / cuplikan judul di dalamnya**, **kurator (`@username`) + waktu relatif asli**, dan **tombol Salin Link yang benar-benar bekerja**.
- Pencarian pintar langsung mencocokkan **nama koleksi, deskripsi, `@kurator`, hingga judul film/serial di dalam koleksi** (dengan badge alasan kecocokan `"Berisi: ..."` bila cocok dari judul film).
- Pengguna dapat langsung membagikan link koleksi tertentu (`/shared-films?collection=<id>`) atau menyalin koleksi publik ke pustaka pribadinya (**"Salin ke Koleksiku"**) tanpa perubahan skema database Supabase.

---

## 2. Arsitektur & Batasan Teknis

### Prinsip Arsitektur
- **Zero DB Migration**: Memanfaatkan tabel Supabase yang sudah ada (`collections`, `collection_items`, `profiles`).
- **Dual-Tree Parity (`AGENTS.md` Rule #1)**: Desktop (`src/pages/SharedFilms.tsx`) dan Mobile (`src/components/mobile/pages/MobileSharedFilms.tsx`) berbagi satu service, satu hook layer, dan komponen kartu bersama agar logika dan tampilan tetap sinkron.
- **UI Guardrails (`AGENTS.md` Rule #2)**:
  - Mobile mempertahankan `PageLayout` dan clearance `pb-24` / `pb-safe-bottom` terhadap `BottomNav` (`z-50`).
  - Media container menggunakan rasio responsif (`aspect-[16/9]` dan `aspect-[2/3]`), bukan tinggi statis besar (`h-[450px]`).
- **Data Null Safety (`AGENTS.md` Rule #3)**: Seluruh akses ke `profiles`, `collection_items`, `vote_average`, `created_at`, dan `poster_path` menggunakan optional chaining dan fallback aman.
- **Konsistensi Visual & Bahasa**: Menyelaraskan estetika editorial bersih dari `DetailListCollection.tsx` (theme-aware light/dark mode, radius `rounded-xl`/`rounded-2xl`, kontras jelas, tanpa blur dekoratif berlebihan) dengan copywriting Bahasa Indonesia yang natural dan konsisten di Desktop & Mobile.

### Struktur File

| File | Peran |
|---|---|
| `src/services/sharedCollections.ts` | Query Supabase lengkap, enrichment metadata riil, smart search/filter/sort, relative time formatter (ID), URL builder, clipboard helper, dan duplikasi koleksi ke akun user. |
| `src/hooks/useSharedCollections.ts` | React Query hooks (`useSharedCollections`, `useSharedCollectionById`) dan mutation (`useDuplicateSharedCollection`). |
| `src/components/shared/SharedPosterMosaic.tsx` | Komponen visual poster grid adaptif (1–4 poster dalam rasio `aspect-[16/9]`) dengan counter `+N` untuk sisa item. |
| `src/components/shared/SharedCollectionCard.tsx` | Kartu koleksi bersih dengan 3 varian (`grid`, `list`, `mobile`), klik kurator untuk filter, badge kecocokan judul film, dan tombol Salin Link real. |
| `src/components/shared/SharedCollectionActions.tsx` | Grup tombol aksi di halaman detail koleksi bersama: **Bagikan Link** dan **Salin ke Koleksiku**. |
| `src/components/CollectionDetails.tsx` | Menambah prop opsional `headerActions?: React.ReactNode` (backward compatible). |
| `src/components/mobile/pages/MobileCollectionDetails.tsx` | Menambah prop opsional `headerActions?: React.ReactNode` (backward compatible). |
| `src/pages/SharedFilms.tsx` | Halaman Desktop Shared Films versi bersih (compact editorial header, toolbar filter/sort/view toggle, grid/list, pagination, deep-link `?collection=<id>`). |
| `src/components/mobile/pages/MobileSharedFilms.tsx` | Halaman Mobile Shared Films versi bersih (parity penuh dengan Desktop, horizontal filter chips, load-more, deep-link, padding detail view yang benar). |
| `src/components/mobile/pages/MobileCollections.tsx` | Menambahkan kartu/tombol pintas halus untuk membuka `/shared-films` langsung dari menu Koleksi Mobile. |
| `src/test/SharedCollections.test.ts` | Unit test murni untuk enrichment, null-safety, smart search (termasuk match judul film), filter/sort, dan formatter tanggal. |
| `src/test/UiSafety.test.tsx` | Tambahan smoke & interaction tests untuk `SharedCollectionCard`, `SharedFilms`, dan `MobileSharedFilms`. |

---

## 3. Rincian Desain UI/UX

### A. Header Compact Editorial (Above-the-Fold)
- **Desktop**:
  - Baris judul bersih dengan border bawah halus (`border-b border-border/60`):
    - Kiri: Judul **Shared Films**, deskripsi singkat 1 baris (*"Koleksi kurasi komunitas EnjunPilem — jelajahi, simpan, atau langsung tonton."*), dan inline meta riil (`{totalCollections} koleksi · {totalItems} judul · {totalCurators} kurator`).
    - Kanan: Tombol sekunder **"Bagikan Koleksimu"** (ikon `Plus` / `Share2`) yang mengarah ke `/collections`.
- **Mobile**:
  - Menggunakan `<PageLayout title="Shared Films" showBackButton={false} actions={...}>` dengan tombol pintas ikon ke `/collections` di header kanan.
  - Sub-strip ringkas di atas search bar berisi info jumlah koleksi & judul tanpa blok hero besar dan tanpa negative-margin hack.

### B. Utility Toolbar ("Langsung Match")
- **Smart Search Input**: Placeholder `"Cari koleksi, film di dalamnya, atau @kurator..."` dengan tombol clear (`X`).
- **Quick Filter Chips**:
  - `Semua` (default)
  - `Film` (koleksi dengan minimal 1 item `movie`)
  - `Serial TV` (koleksi dengan minimal 1 item `tv`)
  - `Rating 7.5+` (koleksi dengan `avgRating >= 7.5`)
  - `Koleksiku` (tampil hanya jika user login dan memiliki minimal 1 koleksi publik)
- **Active Curator Pill**: Saat user mengklik `@username` di kartu manapun, muncul chip aktif `Kurator: @username [×]` yang menyaring semua koleksi dari kurator tersebut.
- **Sort Select**:
  - `Terbaru` (`created_at` desc — default)
  - `Terbanyak Judul` (`itemCount` desc)
  - `Rating Tertinggi` (`avgRating` desc)
  - `Nama A–Z` (`name` asc)
- **View Mode Toggle (Desktop)**: `Grid` (3 kolom) dan `List` (editorial horizontal row).

### C. Anatomi Kartu Koleksi (`SharedCollectionCard`)
- **Tanpa elemen palsu**: Tidak ada heart/comment/view dummy.
- **Tanpa hover overlay pemblokir**: Poster selalu jelas terlihat; hover hanya memberi zoom halus (`scale-[1.03]`) pada gambar dan sorotan border halus (`hover:border-primary/40`).
- **Bagian Visual (`SharedPosterMosaic`)**:
  - Rasio `aspect-[16/9]` pada card grid & mobile (atau thumbnail `w-28 aspect-[16/9]` pada Desktop list view).
  - Menampilkan hingga 4 poster berjajar vertikal rapi (`grid-cols-4` jika ≥ 4, `grid-cols-3` jika 3, `grid-cols-2` jika 2, `grid-cols-1` jika 1) dengan gap tipis `gap-0.5` agar terasa seperti etalase kurasi modern.
  - Slot ke-4 menampilkan overlay lembut `+N` jika `itemCount > 4`.
  - Badge kategori ringkas di pojok kiri atas (misal `14 Judul` atau `Film & Serial`).
- **Bagian Informasi**:
  - Baris judul + badge rating riil (`★ 8.2`, hanya tampil jika `avgRating > 0`).
  - Deskripsi koleksi (maks 2 baris). Jika deskripsi kosong, tampilkan **preview isi judul** (`Interstellar, Arrival, Dune +11 lainnya`) agar tidak pernah terasa kosong dan langsung mudah dicocokkan dengan selera pengguna.
  - Jika hasil pencarian cocok ke salah satu judul film di dalam koleksi (`matchedItemTitle`), tampilkan pill halus `Berisi: Interstellar`.
- **Footer Baris Tunggal**:
  - Kiri: Avatar kecil + tombol `@username` (klik = filter kurator) + `•` + tanggal relatif asli (`2 hari lalu`).
  - Kanan: Ringkasan tipe (`10 Film · 4 TV`) + tombol **Salin Link** (`Link2` -> `Check` selama 2 detik + toast `"Link koleksi disalin"`).

### D. Deep-Link Detail View & Aksi "Salin ke Koleksiku"
- URL sinkron melalui `?collection=<id>` (`useSearchParams`).
- Membuka link `/shared-films?collection=<id>` langsung menampilkan `CollectionDetails` (Desktop) atau `MobileCollectionDetails` (Mobile) dalam mode `readOnly`, lengkap dengan:
  1. Tombol **Bagikan Link** (copy URL canonical `/shared-films?collection=<id>`).
  2. Tombol **Salin ke Koleksiku** (menyalin koleksi + seluruh item ke akun user sebagai koleksi pribadi, dengan konfirmasi toast; jika belum login, menampilkan pesan ramah untuk masuk terlebih dahulu).
- Jika ID pada URL tidak valid atau koleksi diubah jadi pribadi, tampilkan fallback ramah *"Koleksi tidak ditemukan atau sudah bersifat pribadi"* dengan tombol kembali ke daftar Shared Films.

---

## 4. Penanganan Error & Edge Cases

- **Data kosong / null**: `profiles` null -> fallback `@Pengguna`; `poster_path` null -> placeholder ikon `Film`; `vote_average` null/0 -> tidak memengaruhi rata-rata rating; `created_at` tidak valid -> fallback string kosong.
- **Gagal fetch Supabase**: Menampilkan error panel bersih dengan tombol **"Coba Lagi"** (`refetch()`), bukan layar kosong.
- **Hasil filter kosong**: Menampilkan pesan kontekstual (berbeda antara "tidak ada koleksi cocok filter" dengan tombol **"Reset Filter"** vs "belum ada koleksi publik" dengan CTA **"Bagikan Koleksimu"**).
- **Clipboard tidak tersedia**: Fallback ke `document.execCommand('copy')`, lalu tampilkan toast gagal yang jelas bila tetap diblokir browser.

---

## 5. Kriteria Verifikasi

- Unit test `src/test/SharedCollections.test.ts` lulus 100%.
- Smoke & interaction tests di `src/test/UiSafety.test.tsx` lulus 100%.
- `npm run verify-all` (`check-env && tsc --noEmit && vitest run && vite build`) selesai dengan exit code `0`.
