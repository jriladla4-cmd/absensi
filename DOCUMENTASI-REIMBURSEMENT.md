# Dokumentasi Modul Reimbursement

Dokumen ini menjelaskan **seluruh alur reimbursement** di HR System (ABSENSI): konsep bisnis, UI, status, **state transition rules**, **audit trail**, **API error contract**, database, OCR struk, export Excel, dan file terkait.

---

## Daftar Isi

1. [Ringkasan](#1-ringkasan)
2. [Konsep Bisnis](#2-konsep-bisnis)
3. [Status & Alur Kerja](#3-status--alur-kerja)
4. [State Transition Rules](#4-state-transition-rules)
5. [Audit Trail](#5-audit-trail)
6. [Akses Menu & Peran](#6-akses-menu--peran)
7. [UI Karyawan](#7-ui-karyawan)
8. [UI Admin](#8-ui-admin)
9. [Bukti Struk & OCR](#9-bukti-struk--ocr)
10. [Model Data (UI ↔ API ↔ DB)](#10-model-data-ui--api--db)
11. [Database](#11-database)
12. [API Reference](#12-api-reference)
13. [API Error Contract](#13-api-error-contract)
14. [Client Service & Mapper](#14-client-service--mapper)
15. [Export Excel](#15-export-excel)
16. [Notifikasi](#16-notifikasi)
17. [Validasi & Aturan](#17-validasi--aturan)
18. [Struktur File](#18-struktur-file)
19. [Cara Uji Manual](#19-cara-uji-manual)
20. [Catatan / Batasan](#20-catatan--batasan)

---

## 1. Ringkasan

Modul **Reimbursement** dipakai karyawan untuk mengajukan klaim biaya (dengan atau tanpa uang muka), melampirkan bukti/struk, lalu admin menyetujui atau menolak.

| Item | Keterangan |
|------|------------|
| Menu | Permohonan → **Reimburse** (`request.reimburse`) |
| Screen UI | `reimbursement` (list), `reimbursement-form` (form) |
| Entry UI | `src/components/app/PayrollInApp.tsx` |
| API | `/api/reimbursement`, `/api/reimbursement/[id]` |
| DB | Tabel `reimbursement` + `reimbursement_audit` |
| OCR | `tesseract.js` (`ind+eng`) — hanya jalur **Kamera** |
| Transitions | `src/features/reimbursement/transitions.ts` |
| Error contract | `{ success: false, error: { code, message } }` |

---

## 2. Konsep Bisnis

### Field utama klaim

| Konsep UI | Arti | Sumber DB / API |
|-----------|------|-----------------|
| **Tujuan / Keperluan** | Judul klaim | `title` |
| **Proyek** | Konteks / deskripsi | `description` |
| **Tanggal** | Tanggal pengeluaran | `expense_date` |
| **Uang muka** | Advance yang sudah diterima | `advance` |
| **Item rincian** | Daftar deskripsi + nominal | `items` (JSONB) |
| **Total** | Jumlah semua item | `amount` |
| **Saldo** | `total − uang muka` | dihitung di UI/mapper (`balance`) |
| **Bukti** | Foto/PDF struk | `receipt` + `receipt_name` |

### Rumus

```
total   = Σ item.amount
balance = total − advance
```

- `balance >= 0` → karyawan masih berhak klaim sisa.
- `balance < 0` → uang muka lebih besar dari total (tetap boleh disimpan; UI menandai merah).

---

## 3. Status & Alur Kerja

### Status di database

| DB `status` | Arti |
|-------------|------|
| `draft` | Disimpan, belum dikirim ke admin |
| `pending` | Menunggu review admin |
| `approved` | Disetujui |
| `rejected` | Ditolak |

### Status di UI (setelah mapper)

| UI `status` | Mapping dari DB |
|-------------|-----------------|
| `draft` | `draft` |
| `in-progress` | `pending` |
| `done` | `approved` **atau** `rejected` |

Keputusan detail di UI:

- `decision: "approved" | "rejected"`
- `decisionReason` ← `decision_note`

### Diagram alur

```
[Karyawan]
   │
   ├─ Simpan Draft ──────────────► status=draft
   │                                    │
   │                              (Edit / Kirim)
   │                                    ▼
   └─ Kirim Pengajuan ──────────► status=pending
                                        │
                                   [Notify Admin]
                                        │
                                   [Admin Review]
                                   /            \
                              approved        rejected
                                   │              │
                                   ▼              ▼
                            notify user     notify user
                            status=done     status=done
                            decision=approved  decision=rejected
```

---

## 4. State Transition Rules

Aturan eksplisit (sumber kebenaran kode: `src/features/reimbursement/transitions.ts`).

| Current | Action | Next | Employee | Admin |
|---------|--------|------|----------|-------|
| `draft` | **Edit** | `draft` | ✅ (pemilik) | ❌* |
| `draft` | **Submit** | `pending` | ✅ (pemilik) | ❌* |
| `pending` | **Approve** | `approved` | ❌ | ✅ |
| `pending` | **Reject** | `rejected` | ❌ | ✅ |
| `approved` | Edit / Submit / Approve / Reject | — | ❌ | ❌ |
| `rejected` | Edit / Submit / Approve / Reject | — | ❌ | ❌ |

\* Admin hanya boleh Edit/Submit jika ia **pemilik** draft (berperilaku sebagai employee atas klaim sendiri). Admin **tidak** boleh mengedit draft karyawan lain.

Pelanggaran transisi → HTTP **409** dengan kode misalnya:

- `REIMBURSEMENT_NOT_DRAFT`
- `REIMBURSEMENT_NOT_PENDING`
- `REIMBURSEMENT_INVALID_TRANSITION`

---

## 5. Audit Trail

Setiap perubahan status/aksi penting dicatat di tabel `reimbursement_audit`.

### Contoh histori

```
10 Aug 2026 10:21
Employee: Mika
Action: Created
Status: — → draft

10 Aug 2026 10:25
Employee: Mika
Action: Submitted
Status: draft → pending

10 Aug 2026 11:02
Admin: Admin01
Action: Approved
Status: pending → approved
Note: OK, sesuai struk
```

### Action yang dicatat

| `action` | Kapan |
|----------|--------|
| `created` | Insert klaim baru |
| `updated` | Draft diedit (disimpan) |
| `submitted` | Draft → pending (submit / kirim langsung) |
| `approved` | Admin setuju |
| `rejected` | Admin tolak |

### Field audit

| Kolom | Arti |
|-------|------|
| `actor_user_id` / `actor_name` / `actor_role` | Siapa melakukan |
| `action` | Jenis aksi |
| `from_status` / `to_status` | Transisi status |
| `note` | Catatan (mis. decision note) |
| `created_at` | Waktu event |

### API & UI

- `GET /api/reimbursement/[id]` mengembalikan `{ record, audit }`
- PATCH approve/reject/submit/update juga mengembalikan `audit` terbaru
- UI: timeline di **expand kartu** + **modal review admin**

---

## 6. Akses Menu & Peran

| Peran | Bisa |
|-------|------|
| **Employee** | Buat draft, kirim, edit draft sendiri, lihat klaim sendiri, export Excel (data sendiri) |
| **Admin** | Semua di atas (klaim pribadi) **+** Mode Admin: list pending tim, approve/reject, export (termasuk nama karyawan) |

Admin **tidak** melihat draft milik karyawan lain (query admin: `status <> 'draft' OR user_id = viewer`).

Menu: `src/config/app-menu.ts` → `request.reimburse` (`implemented: true`).

---

## 7. UI Karyawan

Lokasi utama: `PayrollInApp.tsx` (`screen === "reimbursement"` / `"reimbursement-form"`).

### 5.1 List pribadi

- Hero hijau: **Total klaim**, hitungan Draft / Menunggu / Selesai.
- Tab filter: Semua · Draft · Diproses · Selesai (dengan jumlah).
- Kartu klaim: tujuan, proyek, tanggal, total / uang muka / saldo, badge status.
- Expand: rincian item, lampiran (unduh), status menunggu / hasil keputusan.
- Draft: tombol **Edit** + **Kirim**.
- Pagination ~20 item/halaman (`ListPager`).
- Tombol **+ Ajukan**, **Export Excel**.

### 5.2 Form pengajuan

Hero ringkasan live: total, uang muka, saldo.

**Bagian 1 — Informasi dasar**

- Tanggal pengeluaran  
- Proyek / konteks  
- Tujuan / keperluan (wajib)  
- Uang muka (Rp)

**Bagian 2 — Rincian pengeluaran**

- Multi-item: deskripsi + jumlah  
- Tambah / hapus item  
- Total & saldo otomatis

**Bagian 3 — Bukti / struk**

- **Kamera** → kamera in-app + OCR auto-isi form  
- **Dari File** → PDF/gambar sebagai lampiran saja (tanpa OCR)

**Aksi bawah (sticky)**

- **Draft** → simpan tanpa kirim  
- **Kirim** → langsung `pending`

---

## 8. UI Admin

Toggle **Mode Admin** (ikon Users / User di header).

### Mode Admin

- Hero statistik: Total (non-draft) · Selesai (approved) · Ditolak · Menunggu.
- Antrian **pending** saja.
- Tombol **Detail** → modal review:
  - Lihat data klaim + item + bukti  
  - Catatan keputusan (opsional)  
  - **Tolak** / **Setuju**

### Mode Personal (admin)

- Sama seperti karyawan: klaim milik admin sendiri.
- Banner mengarahkan ke Mode Admin untuk approve tim.

---

## 9. Bukti Struk & OCR

### 7.1 Dua jalur upload

| Jalur | Perilaku |
|-------|----------|
| **Kamera** | `ProfilePhotoCamera` (default kamera belakang) → kompres JPEG → simpan receipt → **OCR** (`scanReceiptImage`) |
| **Dari File** | `FileReader` → data URL → simpan receipt **tanpa OCR** |

Batas ukuran file (jalur file): **maks 4 MB**.

### 7.2 OCR (Tesseract.js)

| Item | Nilai |
|------|--------|
| Library | `tesseract.js` (`package.json`) |
| Bahasa | `ind+eng` |
| File | `src/features/reimbursement/receipt-ocr.ts` |
| Output | `amount`, `date` (YYYY-MM-DD), `merchant`, `rawText` |

Setelah OCR berhasil, form diisi otomatis:

| Field form | Diisi dari OCR |
|------------|----------------|
| Tanggal | `ocr.date` (jika ada) |
| Proyek | nama toko (`merchant`) |
| Tujuan | `Pembelian di {merchant}` |
| Uang muka | `"0"` jika kosong |
| Item pertama | deskripsi = merchant, amount = total |

> OCR berjalan **di browser** (client-side). Hasil tidak selalu sempurna — user harus koreksi sebelum kirim.

### 7.3 Penyimpanan bukti

Receipt disimpan sebagai **string** di kolom `receipt` (biasanya data URL base64).  
`receipt_name` menyimpan nama file (atau nama generate dari kamera, mis. `struk-YYYYMMDD-HHMM.jpg`).

---

## 10. Model Data (UI ↔ API ↔ DB)

### Mapping field

| UI (`Reimburse`) | API (`ApiReimbursement`) | DB |
|------------------|--------------------------|-----|
| `id` (`RMB-12`) | `id` (number) | `id` |
| `purpose` | `title` | `title` |
| `project` | `description` | `description` |
| `date` / `dateKey` | `expenseDate` | `expense_date` |
| `total` | `amount` | `amount` |
| `advance` | `advance` | `advance` |
| `balance` | — (hitung) | — |
| `items[]` | `items[]` | `items` JSONB |
| `receipt` | `receipt` | `receipt` |
| `receiptName` | `receiptName` | `receipt_name` |
| `status` UI | `status` DB | `status` |
| `decision` | dari `approved`/`rejected` | `status` |
| `decisionReason` | `decisionNote` | `decision_note` |
| `employeeName` | `fullname` | join `users.fullname` |

Mapper: `src/services/mappers/reimbursement.mapper.ts`.

Parse ID UI → number: `RMB-12` → `12` (helper di `PayrollInApp`).

---

## 11. Database

### Tabel `reimbursement`

```sql
CREATE TABLE IF NOT EXISTS reimbursement (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  amount DOUBLE PRECISION NOT NULL,
  advance DOUBLE PRECISION NOT NULL DEFAULT 0,
  expense_date TEXT,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  receipt TEXT,
  receipt_name TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('draft', 'pending', 'approved', 'rejected')),
  approved_by INTEGER REFERENCES users(id),
  decision_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reimbursement_user ON reimbursement(user_id);
```

### Tabel `reimbursement_audit`

```sql
CREATE TABLE IF NOT EXISTS reimbursement_audit (
  id SERIAL PRIMARY KEY,
  reimbursement_id INTEGER NOT NULL REFERENCES reimbursement(id) ON DELETE CASCADE,
  actor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  actor_name TEXT,
  actor_role TEXT,
  action TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reimbursement_audit_reim
  ON reimbursement_audit(reimbursement_id, created_at ASC);
```

Migrasi: `ensureReimbursementSchema()` di `src/lib/db/migrate.ts` (kolom lama + tabel audit).

### Contoh `items` JSONB

```json
[
  { "desc": "Tiket kereta", "amount": 250000 },
  { "desc": "Makan siang", "amount": 75000 }
]
```

---

## 12. API Reference

Base: `/api/reimbursement`  
Auth: JWT Bearer (`Authorization: Bearer <token>`).

### `GET /api/reimbursement`

- **Employee** → klaim milik sendiri.  
- **Admin** → semua non-draft (+ draft milik admin sendiri).

Response:

```json
{ "records": [ /* ApiReimbursement[] */ ] }
```

### `POST /api/reimbursement`

Body (Zod):

| Field | Tipe | Wajib |
|-------|------|-------|
| `title` | string | ya |
| `description` | string | tidak |
| `amount` | number | tidak (bisa dihitung dari items) |
| `advance` | number | tidak (default 0) |
| `expenseDate` | string | tidak |
| `items` | `{ desc, amount }[]` | tidak |
| `receipt` | string | tidak |
| `receiptName` | string | tidak |
| `status` | `"draft"` \| `"pending"` | tidak (default `pending`) |

Aturan: jika bukan draft dan `amount <= 0` → **400**.

### `GET /api/reimbursement/[id]`

- Pemilik atau admin saja.
- Response: `{ "record": {...}, "audit": [ ... ] }`

### `PATCH /api/reimbursement/[id]`

Response sukses (update/submit/decide): `{ "record": {...}, "audit": [ ... ] }`

Tiga bentuk payload:

**1) Submit draft**

```json
{ "action": "submit" }
```

**2) Update draft / kirim ulang**

```json
{
  "title": "...",
  "description": "...",
  "amount": 100000,
  "advance": 0,
  "expenseDate": "2026-08-10",
  "items": [{ "desc": "...", "amount": 100000 }],
  "receipt": "...",
  "receiptName": "...",
  "status": "draft",
  "submit": false
}
```

**3) Keputusan admin**

```json
{
  "status": "approved",
  "decisionNote": "OK, sesuai struk"
}
```

atau `"status": "rejected"`.

Hanya admin yang boleh approve/reject. Hanya klaim `pending` yang bisa diputuskan. Hanya `draft` yang bisa diedit pemilik.

---

## 13. API Error Contract

Semua error API (reimbursement & helper global) memakai bentuk:

```json
{
  "success": false,
  "error": {
    "code": "REIMBURSEMENT_NOT_PENDING",
    "message": "Reimbursement hanya dapat diproses ketika berstatus pending"
  }
}
```

Frontend (`apiFetch`) membaca `error.message` + `error.code` (kompatibel juga dengan format lama `error: string`).

### HTTP status

| HTTP | Arti | Contoh `code` |
|------|------|----------------|
| **400** | Validation error | `VALIDATION_ERROR`, `REIMBURSEMENT_AMOUNT_REQUIRED` |
| **401** | Unauthorized | `UNAUTHORIZED` |
| **403** | Forbidden | `FORBIDDEN` |
| **404** | Tidak ditemukan | `REIMBURSEMENT_NOT_FOUND`, `NOT_FOUND` |
| **409** | Conflict / state berubah | `REIMBURSEMENT_NOT_PENDING`, `REIMBURSEMENT_NOT_DRAFT`, `REIMBURSEMENT_INVALID_TRANSITION`, `CONFLICT` |
| **413** | Receipt terlalu besar | `REIMBURSEMENT_RECEIPT_TOO_LARGE` |
| **500** | Internal server error | `INTERNAL_ERROR` |

### Kode khusus reimbursement

| Code | Situasi |
|------|---------|
| `REIMBURSEMENT_NOT_FOUND` | ID tidak ada |
| `REIMBURSEMENT_NOT_DRAFT` | Edit pada status non-draft |
| `REIMBURSEMENT_NOT_PENDING` | Approve/reject saat bukan pending |
| `REIMBURSEMENT_INVALID_TRANSITION` | Transisi tidak diizinkan |
| `REIMBURSEMENT_AMOUNT_REQUIRED` | Kirim dengan total ≤ 0 |
| `REIMBURSEMENT_RECEIPT_TOO_LARGE` | Payload receipt melebihi batas (~4 MB) |

Implementasi: `src/lib/api-error.ts`, `src/lib/api-response.ts`.

---

## 14. Client Service & Mapper

### Service — `src/services/reimbursement.service.ts`

| Fungsi | HTTP |
|--------|------|
| `fetchReimbursements()` | `GET /api/reimbursement` |
| `fetchReimbursementDetail(id)` | `GET /api/reimbursement/:id` → `{ record, audit }` |
| `createReimbursement(payload)` | `POST /api/reimbursement` |
| `updateReimbursement(id, payload)` | `PATCH /api/reimbursement/:id` |
| `submitReimbursementDraft(id)` | `PATCH` + `{ action: "submit" }` |
| `updateReimbursementDecision(id, status, note?)` | `PATCH` + approve/reject |

### DB layer — `src/lib/db/reimbursement-db.ts`

| Fungsi | Peran |
|--------|--------|
| `listReimbursementsForUser` | List milik user |
| `listAllReimbursements` | List admin |
| `getReimbursementById` | Detail |
| `listReimbursementAudit` | Histori audit |
| `appendReimbursementAudit` | Tulis event audit |
| `createReimbursement` | Insert + audit + notify admin jika pending |
| `updateReimbursement` | Update draft + audit |
| `submitDraftReimbursement` | draft → pending + audit |
| `updateReimbursementStatus` | approve/reject + audit + notify user |

### Konstanta UI — `src/features/reimbursement/constants.ts`

- `reimStatusCfg` — label/warna badge Draft / Diproses / Selesai  
- `fmtRp(n)` — format Rupiah `id-ID`

---

## 15. Export Excel

File: `src/lib/export-reimbursement-excel.ts`  
Dipanggil dari tombol Download di list.

Isi ringkas sheet:

- Header identitas (nama/email/dept jika ada)  
- Ringkasan jumlah per status  
- Tabel baris klaim (tanggal, tujuan, proyek, total, uang muka, saldo, status, …)  
- Mode admin menambah kolom nama karyawan  

Library: **ExcelJS** (dynamic import).

---

## 16. Notifikasi

| Event | Penerima | Judul contoh |
|-------|----------|--------------|
| Klaim dikirim (`pending`) | Semua admin | `Reimbursement Baru` |
| Disetujui | Pemilik klaim | `Reimbursement Disetujui` |
| Ditolak | Pemilik klaim | `Reimbursement Ditolak` |

Tipe notifikasi: `"approval"`.  
Helper: `notifyAdmins` / `createNotification` di `notifications-db`.

---

## 17. Validasi & Aturan

| Aturan | Di mana |
|--------|---------|
| Tujuan/title wajib di UI | `submitReimForm` |
| Total > 0 saat kirim (bukan draft) | API POST/PATCH + `submitDraftReimbursement` |
| Hanya draft yang bisa diedit | `updateReimbursement` |
| Hanya pending yang bisa di-approve/reject | `updateReimbursementStatus` |
| Approve/reject hanya admin | `requireAdmin` di PATCH |
| Karyawan tidak bisa akses klaim orang lain | GET by id |
| Receipt file max 4 MB | `handleReimReceiptFile` |
| OCR hanya dari kamera | desain UI saat ini |

---

## 18. Struktur File

```
src/
├── app/api/reimbursement/
│   ├── route.ts                 # GET list, POST create
│   └── [id]/route.ts            # GET detail+audit, PATCH update/submit/decide
├── components/app/
│   └── PayrollInApp.tsx         # UI list + form + modal admin + audit timeline + OCR
├── features/reimbursement/
│   ├── index.ts
│   ├── constants.ts             # status badge, fmtRp
│   ├── transitions.ts           # state machine + receipt size guard
│   └── receipt-ocr.ts           # Tesseract parse + scan
├── lib/
│   ├── api-error.ts             # ApiError + codes
│   ├── api-response.ts          # jsonOk / jsonApiError / handleApiError
│   ├── db/reimbursement-db.ts   # query + audit trail
│   └── export-reimbursement-excel.ts
├── services/
│   ├── api-client.ts            # parse error { code, message }
│   ├── reimbursement.service.ts
│   └── mappers/reimbursement.mapper.ts
└── types/
    └── reimbursement.ts         # Reimburse, audit types, payload
```

Komponen kamera yang dipakai: `src/features/employees/ProfilePhotoCamera.tsx`.

---

## 19. Cara Uji Manual

1. Login sebagai **karyawan**.  
2. Menu **Permohonan → Reimburse → Ajukan**.  
3. Isi form manual **atau** foto struk lewat **Kamera** (cek OCR mengisi field).  
4. Simpan **Draft** → muncul di tab Draft → expand kartu → cek **Audit Trail** (`Created`).  
5. **Kirim** → audit bertambah `Submitted` (`draft → pending`).  
6. Login **admin** → Mode Admin → Detail → lihat audit → **Setuju** / **Tolak** (isi note).  
7. Pastikan audit `Approved`/`Rejected` + note.  
8. Kembali ke karyawan → status **Selesai** + audit di expand.  
9. Uji error: approve klaim yang sudah approved → diharapkan **409** `REIMBURSEMENT_NOT_PENDING`.  
10. Uji **Export Excel**.

Jalankan migrate agar tabel audit ada: `/api/db/migrate`.

---

## 20. Catatan / Batasan

- Receipt base64 di kolom TEXT bisa membuat payload besar; untuk produksi jangka panjang pertimbangkan object storage.  
- OCR bergantung kualitas foto & hasil Tesseract; bukan 100% akurat.  
- Tidak ada multi-level approval (hanya admin).  
- Tidak ada integrasi payroll otomatis setelah approved (modul payroll masih Coming Soon).  
- Permission matrix Settings **belum** di-enforce ke API reimbursement (masih role `admin` / `employee`).  
- Audit trail reimbursement sudah ada; modul leave/overtime belum memakai pola yang sama.

---

*Dokumen ini fokus pada modul Reimbursement saja. Untuk gambaran sistem secara umum, lihat `DOCUMENTASI.md` / `IMPLEMENTASI-LENGKAP.md`.*
