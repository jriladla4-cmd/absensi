
# HR System - Human Resources

Aplikasi absensi, reimbursement, izin, lembur, pengumuman, dan manajemen karyawan.

> ⚠️ **IMPORTANT**: Sistem ini memiliki beberapa **critical gaps** yang harus diimplementasi sebelum production deployment. Lihat [CRITICAL_GAPS.md](./CRITICAL_GAPS.md)

## 📚 Dokumentasi

| Dokumen | Deskripsi | Untuk Siapa |
|---------|-----------|-------------|
| **[DOKUMENTASI_LENGKAP.md](./DOKUMENTASI_LENGKAP.md)** | Dokumentasi teknis lengkap 100+ halaman | Developer, Technical Lead |
| **[CRITICAL_GAPS.md](./CRITICAL_GAPS.md)** ⚠️ | Production blockers & security issues | Product Manager, CTO |
| **[QUICK_REFERENCE.md](./QUICK_REFERENCE.md)** | Cheat sheet & quick reference | Developer (daily use) |
| **[DOCUMENTASI.md](./DOCUMENTASI.md)** | Dokumentasi dasar (legacy) | General reference |

## Menjalankan Aplikasi

```bash
npm install
cp .env.example .env.local   # lalu isi DATABASE_URL & JWT_SECRET
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

### ⚠️ Before Production

Sistem ini memiliki **4 critical production blockers** yang MUST FIX:

1. ❌ **Auto-mark Absent Cron Job** - Tidak ada mekanisme otomatis untuk mark absent
2. ❌ **Shift Assignment per Karyawan** - Shift hanya di level department
3. ❌ **Attendance Correction Flow** - Tidak ada cara koreksi absensi
4. ⚠️ **Auto-create Attendance dari Leave** - Logic belum clear

**Detail lengkap**: Lihat [CRITICAL_GAPS.md](./CRITICAL_GAPS.md)

### Akun demo

| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@payrollin.id` | `admin123` |
| Karyawan | `budi@payrollin.id` | `employee123` |

## Scripts

| Perintah | Deskripsi |
|----------|-----------|
| `npm run dev` | Menjalankan development server |
| `npm run build` | Build production |
| `npm run start` | Menjalankan production server |
| `npm run lint` | Lint kode |
| `npm run db:migrate` | Migrasi database (via API) |

## Tech Stack

- **Next.js 15** (App Router)
- **React 18**
- **PostgreSQL** + JWT auth
- **Tailwind CSS v4**
- **Recharts** untuk grafik
- **Lucide React** untuk ikon
