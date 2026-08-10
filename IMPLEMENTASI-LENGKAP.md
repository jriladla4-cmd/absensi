# HR System — Dokumentasi Implementasi Lengkap

Dokumen ini merangkum **semua yang sudah dibangun** di aplikasi HR System (ABSENSI), dengan penekanan khusus pada **bagaimana data ditampilkan sebagai chart** di Admin Dashboard — termasuk mengapa chart saat ini terasa “kurang pas”.

> Dokumen terpisah: [`DOCUMENTASI.md`](./DOCUMENTASI.md) berisi panduan instalasi, API lama, dan troubleshooting umum.

---

## Daftar Isi

1. [Gambaran Umum](#1-gambaran-umum)
2. [Arsitektur Aplikasi](#2-arsitektur-aplikasi)
3. [Autentikasi & Session](#3-autentikasi--session)
4. [Menu & Status Implementasi](#4-menu--status-implementasi)
5. [Modul yang Sudah Jadi (Per Fitur)](#5-modul-yang-sudah-jadi-per-fitur)
6. [Modul Karyawan (Detail)](#6-modul-karyawan-detail)
7. [Modul Settings Admin (Detail)](#7-modul-settings-admin-detail)
8. [Chart & Visualisasi Data](#8-chart--visualisasi-data)
9. [Database & Migrasi](#9-database--migrasi)
10. [API Baru (Ringkas)](#10-api-baru-ringkas)
11. [Yang Belum / Placeholder](#11-yang-belum--placeholder)
12. [Rekomendasi Perbaikan Chart](#12-rekomendasi-perbaikan-chart)

---

## 1. Gambaran Umum

| Item | Keterangan |
|------|------------|
| Nama | **HR System** |
| Entry point | `src/app/page.tsx` → `PayrollInApp.tsx` (~4100+ baris) |
| Router | Client-side state `screen` + `NavRoute` dari `app-menu.ts` |
| Database | PostgreSQL |
| Auth | JWT Bearer, token di `localStorage` (`payrollin_token`) |
| Bahasa UI | Indonesia |

**Akun demo:**
- Admin: `admin@payrollin.id` / `admin123`
- Karyawan: `budi@payrollin.id` / `employee123`

---

## 2. Arsitektur Aplikasi

```
Browser
  └── Next.js App Router (src/app/page.tsx)
        └── PayrollInApp.tsx          ← semua layar UI
              ├── AppSidebar          ← menu dari app-menu.ts
              ├── resolveNavRoute()   ← route → screen
              └── features/*          ← halaman modular (employees, settings, chat, …)
        └── API Routes (src/app/api/**)
              └── lib/db/*-db.ts      ← query PostgreSQL
```

**File penting:**

| File | Fungsi |
|------|--------|
| `src/config/app-menu.ts` | Definisi menu sidebar + `implemented: true/false` |
| `src/lib/nav-routes.ts` | Mapping `NavRoute` → `Screen` |
| `src/types/navigation.ts` | Tipe `Screen` (login, home, admin, employee-*, settings-*, …) |
| `src/components/app/PayrollInApp.tsx` | Router utama + Admin Dashboard + chart |
| `src/lib/db/migrate.ts` | Schema DB + seed awal |

---

## 3. Autentikasi & Session

### Alur login
1. User login → `POST /api/auth/login` → token JWT disimpan ke `localStorage`
2. Saat app dibuka ulang → **splash loading** (`authBootstrapping`) → cek token → `GET /api/profile`
3. Jika valid → langsung ke `home` (karyawan) atau `admin` (admin)
4. Jika tidak valid → halaman login

### Peran
| Role DB (`users.role`) | Akses |
|------------------------|-------|
| `admin` | Semua menu admin + Settings |
| `employee` | Menu karyawan (tanpa Settings admin) |

> **Catatan:** Modul Settings punya tabel `app_roles` terpisah (Super Admin, HR Admin, Manager, Employee) untuk Role Management — belum di-wire ke login JWT saat ini.

---

## 4. Menu & Status Implementasi

### ✅ Sudah aktif (`implemented: true`)

| Grup Menu | Item |
|-----------|------|
| **Dashboard** | Home karyawan / Admin dashboard |
| **Absensi** | Check In, Check Out, Live GPS, Riwayat |
| **Permohonan** | Izin, Sakit, Cuti, WFH, Lembur, Dinas, Reimburse, Riwayat |
| **Pengumuman** | Pengumuman, Chat Internal |
| **Karyawan (user)** | Profil Saya, Direktori, Dept & Jabatan, Status Saya, Kontrak Saya, Dokumen Saya |
| **Karyawan (admin)** | Data Karyawan, Tambah, Departemen, Jabatan, Divisi, Status, Kontrak, Dokumen |
| **Settings (admin)** | Role Management, Permission, Lokasi Kantor, Jam Kerja, Hari Libur |

### ⏳ Coming Soon (`implemented: false`)

| Grup | Contoh |
|------|--------|
| Payroll | Slip Gaji, Riwayat Gaji, Komponen, Tunjangan, Bonus, … |
| Performance/KPI | Penilaian, Target, Review Bulanan, … |
| Menu lain | Jadwal & Shift, Laporan, Recruitment, Training (di-comment di `app-menu.ts`) |

---

## 5. Modul yang Sudah Jadi (Per Fitur)

### 5.1 Dashboard Karyawan (`screen: home`)

**Bukan chart** — menampilkan:
- Jam live + status absen hari ini (masuk/keluar)
- Tombol Absen Masuk / Keluar
- **4 kartu rekap bulanan** (angka saja): Hadir, Telat, Izin, Cuti — dari `attSummary` / API absensi
- Riwayat absensi 3 terakhir (list, bukan grafik)

**Sumber data:** `GET /api/attendance/today` + `GET /api/attendance`

---

### 5.2 Admin Dashboard (`screen: admin`)

**Komponen utama:**

| Bagian | Tipe UI | Sumber data |
|--------|---------|-------------|
| Butuh Persetujuan | 3 kartu klik (Izin, Lembur, Reimburse) | `GET /api/admin/dashboard` |
| Rekap statistik | 5 kartu angka (Total Karyawan, Hadir, Telat, Izin/Cuti, Tidak Hadir) | `todayStats` dari dashboard API |
| **Tren Mingguan** | **BarChart (Recharts)** | `weeklyChart` dari dashboard API |
| **Tren Bulanan (%)** | **AreaChart (Recharts)** | ⚠️ **Data statis placeholder** |
| Rekap Karyawan Hari Ini | Tabel | `GET /api/admin/dashboard` + attendance today |

---

### 5.3 Absensi

- GPS geofencing ke lokasi kantor (`office_settings` + `office-config.ts`)
- Foto wajib saat check-in/out
- Riwayat + export Excel (`report.export-excel` → tab riwayat absensi)
- Peta Leaflet (`LocationMap.tsx`)

---

### 5.4 Permohonan (Izin, Sakit, Cuti, WFH, Dinas, Lembur, Reimburse)

- Form pengajuan per jenis
- Admin view: approval inbox + statistik kartu (bukan chart global)
- Riwayat permohonan terpisah

---

### 5.5 Pengumuman & Chat

- CRUD pengumuman (admin)
- Chat ruang perusahaan (real-time polling)

---

## 6. Modul Karyawan (Detail)

### 6.1 Halaman User (6 menu)

| Route | Screen | File UI | API |
|-------|--------|---------|-----|
| `employees.my-profile` | `employee-self` | `EmployeeSelfPage.tsx` | `PATCH /api/profile` |
| `employees.directory` | `employee-directory` | `EmployeeDirectoryPage.tsx` | `GET /api/employees/directory` |
| `employees.org` | `employee-org` | `EmployeeOrgPage.tsx` | `GET /api/employees/org` |
| `employees.my-status` | `employee-my-status` | `EmployeeMyStatusPage.tsx` | profil user |
| `employees.my-contracts` | `employee-my-contracts` | `EmployeeMyContractsPage.tsx` | `GET /api/employees/contracts` |
| `employees.my-documents` | `employee-my-documents` | `EmployeeMyDocumentsPage.tsx` | `GET/POST /api/employees/documents` |

### 6.2 Halaman Admin (8 menu)

| Route | Screen | File UI |
|-------|--------|---------|
| `employees.list` / `employees.add` | `employees` | Form + tabel di `PayrollInApp.tsx` |
| `employees.departments` | `employee-admin-departments` | `AdminDepartmentsPage.tsx` |
| `employees.positions` | `employee-admin-positions` | `AdminPositionsPage.tsx` |
| `employees.divisions` | `employee-admin-divisions` | `AdminDivisionsPage.tsx` |
| `employees.status` | `employee-admin-status` | `AdminStatusPage.tsx` |
| `employees.contracts` | `employee-admin-contracts` | `AdminContractsPage.tsx` |
| `employees.documents` | `employee-admin-documents` | `AdminDocumentsPage.tsx` |

### 6.3 Database HR Karyawan

Tabel: `employee_contracts`, `employee_documents`, `divisions`, `employee_status_history`  
Kolom tambahan `users`: `employment_status`, `division_id`, `app_role_id`

### 6.4 UI Dropdown

Semua dropdown di modul karyawan memakai **`EmployeeSelect`** → **`ThemedSelect`** (Radix UI), bukan `<select>` HTML native — agar terbaca di dark mode.

---

## 7. Modul Settings Admin (Detail)

Hanya admin. Semua `implemented: true`.

| Route | Screen | Halaman | Fungsi |
|-------|--------|---------|--------|
| `settings.roles` | `settings-roles` | `SettingsRolesPage` | CRUD role aplikasi |
| `settings.permissions` | `settings-permissions` | `SettingsPermissionsPage` | Matrix izin V/C/E/D |
| `settings.office` | `settings-offices` | `SettingsOfficesPage` | CRUD lokasi + peta |
| `settings.work-hours` | `settings-work-hours` | `SettingsWorkHoursPage` | CRUD shift kerja |
| `settings.holidays` | `settings-holidays` | `SettingsHolidaysPage` | Kalender libur + import nasional |

### Tabel DB Settings

- `app_roles` — role (Super Admin, HR Admin, Manager, Employee) + seed default
- `role_permissions` — izin per modul per role
- `work_shifts` — jam kerja + toleransi telat
- `holidays` — hari libur nasional/custom
- `office_settings` — sudah ada sejak awal (dipakai geofencing)

### API Settings

```
GET/POST   /api/admin/settings/roles
PATCH/DEL  /api/admin/settings/roles/[id]
GET/PATCH  /api/admin/settings/permissions
GET/POST   /api/admin/settings/offices
PATCH/DEL  /api/admin/settings/offices/[id]
GET/POST   /api/admin/settings/work-shifts
PATCH/DEL  /api/admin/settings/work-shifts/[id]
GET/POST   /api/admin/settings/holidays
DELETE     /api/admin/settings/holidays/[id]
POST       /api/admin/settings/holidays/import
```

---

## 8. Chart & Visualisasi Data

> **Ini bagian paling relevan** untuk masalah “chart kurang pas”.

### 8.1 Di mana chart dipakai?

Saat ini **hanya ada 2 chart**, keduanya di **Admin Dashboard** (`PayrollInApp.tsx` baris ~4113–4121), library **Recharts**:

| Chart | Komponen | Judul UI |
|-------|----------|----------|
| Grafik batang | `BarChart` + `Bar` | **Tren Mingguan** |
| Grafik area | `AreaChart` + `Area` | **Tren Bulanan (%)** |

**Tidak ada chart** di: Home karyawan, halaman absensi, permohonan, karyawan, atau settings.

---

### 8.2 Alur data → chart (diagram)

```
PostgreSQL (attendance)
        │
        ▼
getAdminDashboard()          ← src/lib/db/users-db.ts
        │
        ├── todayStats       → kartu statistik (bukan chart)
        ├── weeklyChart      → BarChart "Tren Mingguan"  ✅ data nyata
        └── (tidak ada monthlyChart)
                │
                ▼
PayrollInApp.tsx
        │
        ├── weeklyData = dash?.weeklyChart ?? EMPTY_WEEKLY_CHART
        └── monthlyData = EMPTY_MONTHLY_DATA   ⚠️ SELALU PLACEHOLDER
```

---

### 8.3 Chart 1: Tren Mingguan (BarChart)

#### Query SQL (backend)

```sql
SELECT TO_CHAR(d::date, 'Dy') AS day,
       COUNT(*) FILTER (WHERE a.status = 'hadir')::text AS hadir,
       COUNT(*) FILTER (WHERE a.status = 'telat')::text AS telat
FROM generate_series(CURRENT_DATE - INTERVAL '6 days', CURRENT_DATE, '1 day') d
LEFT JOIN attendance a ON a.date_key = TO_CHAR(d::date, 'YYYY-MM-DD')
GROUP BY d ORDER BY d
```

**Artinya:** 7 hari terakhir (hari ini − 6), hitung **jumlah baris** absensi berstatus `hadir` dan `telat` per hari.

#### Render (frontend)

```tsx
<BarChart data={weeklyData} barGap={3} barCategoryGap="30%">
  <XAxis dataKey="day" />
  <YAxis hide />                    // ← sumbu Y disembunyikan
  <Bar dataKey="hadir" fill="#6366f1" />
  <Bar dataKey="telat" fill="#f59e0b" />
</BarChart>
```

#### Kenapa terasa “kurang pas”

| Masalah | Penjelasan |
|---------|------------|
| **Label hari campur bahasa** | PostgreSQL `TO_CHAR(..., 'Dy')` menghasilkan singkatan **Inggris** (`Mon`, `Tue`, …). Fallback `EMPTY_WEEKLY_CHART` pakai **Indonesia** (`Sen`, `Sel`, …). Tampilan tidak konsisten. |
| **Bukan “per karyawan”** | Query menghitung **jumlah record** absensi, bukan `COUNT(DISTINCT user_id)`. Jika ada duplikat record per hari, angka membengkak. |
| **Hanya 2 status** | Izin, cuti, sakit, absent, WFH tidak masuk chart — padahal kartu statistik di atas menampilkannya. |
| **Sumbu Y disembunyikan** | `YAxis hide` — pengguna tidak tahu skala (apakah 1, 5, atau 50?). Bar pendek terlihat “kosong”. |
| **Tinggi chart kecil** | `height={160}` — area grafik sempit, bar terlihat pendek. |
| **Tidak ada label angka di bar** | Harus hover tooltip dulu untuk lihat nilai. |
| **Rentang waktu tetap 7 hari** | Tidak bisa pilih minggu/bulan lain dari UI. |

---

### 8.4 Chart 2: Tren Bulanan (%) (AreaChart)

#### Sumber data

```tsx
// PayrollInApp.tsx
const monthlyData = EMPTY_MONTHLY_DATA;  // ← TIDAK dari API
```

#### Isi placeholder (`src/types/index.ts`)

```ts
export const EMPTY_MONTHLY_DATA = [
  { month: "Jan", value: 0 },
  { month: "Feb", value: 0 },
  // … Jul → semua value: 0
];
```

#### Render

```tsx
<AreaChart data={monthlyData}>
  <YAxis hide domain={[0, 100]} />   // diasumsikan persentase 0–100%
  <Area dataKey="value" ... />
</AreaChart>
```

#### Kenapa terasa “kurang pas”

| Masalah | Penjelasan |
|---------|------------|
| **Bukan data nyata** | Chart selalu **garis datar di 0** — tidak ada query backend untuk tren bulanan. |
| **Judul menyesatkan** | Label “Tren Bulanan **(%)**” tapi tidak ada perhitungan persentase apapun. |
| **Hanya 7 bulan** | Data placeholder Jan–Jul, tidak sampai Des. |
| **Tidak jelas metriknya** | % hadir? % telat? % kehadiran? Tidak didefinisikan. |

**Kesimpulan:** Chart kanan saat ini adalah **dekorasi placeholder**, bukan visualisasi data bisnis.

---

### 8.5 Kartu statistik (bukan chart, tapi terkait)

5 kartu di admin dashboard (Total Karyawan, Hadir, Telat, Izin/Cuti, Tidak Hadir):

- **Sumber:** `todayStats` dari `getAdminDashboard()` — hanya **hari ini**
- **Persentase badge:** `hadir / totalEmployees * 100` — pembanding total karyawan aktif
- **Bukan chart** — angka + ikon + badge persen

Ini **konsisten dengan data API**, berbeda dengan chart bulanan.

---

### 8.6 Konstanta fallback chart

| Konstanta | File | Dipakai saat |
|-----------|------|--------------|
| `EMPTY_WEEKLY_CHART` | `src/types/index.ts` | API dashboard gagal / belum load |
| `EMPTY_MONTHLY_DATA` | `src/types/index.ts` | **Selalu** (chart bulanan) |
| `EMPTY_LEAVE_WEEKLY` | `src/types/index.ts` | Didefinisikan, **belum dipakai** di UI chart |

---

## 9. Database & Migrasi

Migrasi otomatis via `ensureDatabase()` di setiap request API (`src/lib/db/migrate.ts`).

### Schema utama

| Tabel | Modul |
|-------|-------|
| `users`, `departments`, `positions` | Karyawan dasar |
| `attendance` | Absensi |
| `leave_requests`, `overtime_requests`, `reimbursement` | Permohonan |
| `announcements`, `chat_*` | Komunikasi |
| `employee_contracts`, `employee_documents` | HR karyawan |
| `divisions`, `employee_status_history` | Struktur & status |
| `office_settings` | Lokasi kantor |
| `app_roles`, `role_permissions` | Settings role |
| `work_shifts`, `holidays` | Settings jam & libur |

Endpoint manual: `GET/POST /api/db/migrate`

---

## 10. API Baru (Ringkas)

### Karyawan
```
GET  /api/employees/directory
GET  /api/employees/org
GET  /api/employees/contracts
GET  /api/employees/documents
POST /api/employees/documents
GET  /api/admin/departments, /positions, /divisions
GET  /api/admin/employee-status
GET  /api/admin/contracts, /documents
GET  /api/admin/users
```

### Dashboard (chart)
```
GET /api/admin/dashboard
→ { totalEmployees, todayStats, pendingLeaves, pendingReimbursements,
    pendingOvertime, weeklyChart: [{ day, hadir, telat }] }
```

---

## 11. Yang Belum / Placeholder

| Area | Status |
|------|--------|
| Chart tren bulanan | Placeholder `EMPTY_MONTHLY_DATA` |
| Payroll (semua submenu) | Coming Soon |
| KPI / Performance | Coming Soon |
| Export PDF karyawan | Belum |
| Filter dept/jabatan di list karyawan | Hanya status + teks |
| Form karyawan: NIK, alamat, divisi | Partial |
| `app_roles` → login JWT | Role DB terpisah, belum enforce |
| Permission matrix | UI ada, belum enforce di API routes |
| Notifikasi kontrak hampir habis | Belum |
| Admin upload dokumen untuk karyawan | Belum (hanya verifikasi) |

---

## 12. Rekomendasi Perbaikan Chart

Agar chart “pas” dengan data bisnis:

### A. Tren Mingguan (prioritas tinggi)

1. **Query per karyawan unik:**
   ```sql
   COUNT(DISTINCT a.user_id) FILTER (WHERE a.status = 'hadir')
   ```
2. **Label hari Indonesia:** `TO_CHAR(d, 'Dy', 'NLS_DATE_LANGUAGE=INDONESIAN')` atau mapping di JS.
3. **Tampilkan sumbu Y** atau `LabelList` di atas bar.
4. **Tinggi chart** naik ke `220–280px`.
5. **Tambah series** (opsional): izin, absent — atau stacked bar.
6. **Tooltip** format: `"Sen: 12 hadir, 2 telat"`.

### B. Tren Bulanan (prioritas tinggi)

1. **Buat query baru** di `getAdminDashboard()` atau endpoint terpisah:
   - Misal: `% kehadiran = hadir / (hadir + telat + absent)` per bulan, 6–12 bulan terakhir.
2. **Ganti** `monthlyData = EMPTY_MONTHLY_DATA` dengan data API.
3. **Selaraskan judul** dengan metrik (mis. “% Kehadiran Bulanan”).
4. **Tampilkan Y-axis** 0–100% dengan label.

### C. Konsistensi UI

- Kartu statistik (hari ini) vs chart mingguan vs chart bulanan harus pakai **definisi metrik yang sama**.
- Pertimbangkan **satu komponen** `DashboardCharts.tsx` terpisah dari `PayrollInApp.tsx` agar lebih mudah dirawat.

---

## Lampiran: File Chart Terkait

| File | Peran |
|------|-------|
| `src/components/app/PayrollInApp.tsx` | Render BarChart + AreaChart |
| `src/lib/db/users-db.ts` | `getAdminDashboard()` + query `weeklyChart` |
| `src/app/api/admin/dashboard/route.ts` | API endpoint |
| `src/types/index.ts` | `EMPTY_WEEKLY_CHART`, `EMPTY_MONTHLY_DATA` |
| `src/types/admin.ts` | Tipe `AdminDashboard` |
| `src/components/ui/chart.tsx` | Wrapper Recharts shadcn (belum dipakai di dashboard) |

---

*Dokumen ini dibuat berdasarkan state kode per Juli 2026. Untuk perubahan terbaru, cek `git log` atau bandingkan dengan `DOCUMENTASI.md`.*
