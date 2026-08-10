# 🚨 CRITICAL GAPS - PRODUCTION CHECKLIST

> **Status**: Sistem belum production-ready  
> **Last Updated**: August 5, 2026  
> **Priority**: HIGH - Must fix before deployment

---

## Executive Summary

Sistem HR PayrollIn memiliki **15 critical gaps** yang harus ditangani sebelum production deployment. Gaps ini dikategorikan menjadi:

- 🔴 **4 Production Blockers** - MUST FIX (sistem tidak akan berfungsi dengan benar)
- 🟠 **4 Security Concerns** - SHOULD FIX (rawan fraud & abuse)
- 🟡 **7 UX/Functional Gaps** - NICE TO HAVE (improve user experience)

---

## 🔴 CRITICAL - Production Blockers

### 1. Auto-mark Absent (Cron Job)
**Status**: ❌ NOT IMPLEMENTED  
**Priority**: P0 - CRITICAL  
**Effort**: 2-3 days

**Problem**:
- Tidak ada mekanisme otomatis untuk menandai karyawan yang tidak check-in sebagai "absent"
- Data absensi tidak akurat untuk payroll
- Admin harus manual check setiap hari

**Impact on Business**:
- Payroll calculation tidak reliable
- Compliance issue untuk attendance tracking
- Manual work untuk admin

**Solution Required**:
- Daily cron job (23:59 setiap hari)
- Logic: Check semua active employees → if no check-in & no approved leave → mark as absent
- Send notifications ke karyawan yang absent

**Implementation**:
```typescript
// src/lib/cron/mark-absent.ts
cron.schedule('59 23 * * *', async () => {
  await markAbsentEmployees();
});
```

**Acceptance Criteria**:
- [ ] Cron job berjalan setiap hari pukul 23:59
- [ ] Employee tanpa check-in & tanpa leave = marked as "absent"
- [ ] Holiday & weekend di-skip
- [ ] Notification dikirim ke employee
- [ ] Log activity untuk audit

---

### 2. Shift Assignment per Karyawan
**Status**: ❌ NOT IMPLEMENTED  
**Priority**: P0 - CRITICAL  
**Effort**: 3-5 days

**Problem**:
- `work_shifts` table hanya link ke `department_id`, tidak ada per-user assignment
- Tidak bisa handle shift bergantian (shift 1/2/3) untuk karyawan di department sama
- Late detection tidak akurat

**Impact on Business**:
- Cannot support shift rotation
- Inaccurate late/on-time detection
- Limited to one shift per department

**Solution Required**:
```sql
-- Option A: Simple column
ALTER TABLE users ADD COLUMN default_shift_id INTEGER REFERENCES work_shifts(id);

-- Option B: Flexible scheduling
CREATE TABLE shift_schedules (
  user_id INTEGER NOT NULL REFERENCES users(id),
  date_key TEXT NOT NULL,
  shift_id INTEGER NOT NULL REFERENCES work_shifts(id),
  PRIMARY KEY (user_id, date_key)
);
```

**Acceptance Criteria**:
- [ ] Each user can have assigned shift
- [ ] Support shift rotation (berbeda per hari)
- [ ] Late detection based on individual shift
- [ ] Admin UI untuk assign shifts
- [ ] API endpoints untuk shift management

---

### 3. Attendance Correction Flow
**Status**: ❌ NOT IMPLEMENTED  
**Priority**: P0 - CRITICAL  
**Effort**: 5-7 days

**Problem**:
- Tidak ada cara untuk karyawan ajukan koreksi absensi
- Lupa check-in/out tidak bisa dikoreksi
- GPS error tidak ada recourse

**Impact on Business**:
- Employee frustration (genuine mistakes tidak bisa diperbaiki)
- HR complaints
- Manual intervention by admin tanpa proper workflow

**Solution Required**:
```sql
CREATE TABLE attendance_corrections (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  attendance_id INTEGER,
  date_key TEXT NOT NULL,
  correction_type TEXT NOT NULL,
  requested_check_in TEXT,
  requested_check_out TEXT,
  reason TEXT NOT NULL,
  evidence TEXT,
  status TEXT DEFAULT 'pending',
  approved_by INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Acceptance Criteria**:
- [ ] Employee can submit correction request
- [ ] Types: missing check-in, missing check-out, wrong time, wrong status
- [ ] Upload evidence (screenshot, documents)
- [ ] Admin approval workflow
- [ ] Auto-update attendance record setelah approved
- [ ] Notification ke employee pada approval/rejection
- [ ] Audit log

---

### 4. Auto-create Attendance dari Leave Multi-hari
**Status**: ⚠️ UNCLEAR / PARTIAL  
**Priority**: P1 - HIGH  
**Effort**: 2-3 days

**Problem**:
- Documentation tidak clear apakah sistem auto-create attendance untuk setiap hari dalam leave range
- Jika manual, admin harus iterate sendiri

**Impact on Business**:
- Attendance records incomplete untuk periode cuti
- Payroll calculation errors
- Reporting inaccurate

**Solution Required**:
```typescript
// When approving leave, iterate startDate to endDate
for (let date = startDate; date <= endDate; date++) {
  // Skip weekends & holidays
  // Create attendance record with status = leaveType
  await createAttendanceRecord(userId, date, leaveType);
}
```

**Acceptance Criteria**:
- [ ] Auto-create attendance untuk setiap hari dalam leave range
- [ ] Skip weekends (configurable)
- [ ] Skip national holidays
- [ ] Status = leave type (cuti, izin, sakit, wfh)
- [ ] Update jika record sudah ada (ON CONFLICT)

---

## 🟠 IMPORTANT - Security & Anti-Fraud

### 5. Mock GPS Detection
**Status**: ❌ NOT IMPLEMENTED  
**Priority**: P1 - HIGH  
**Effort**: 5-7 days

**Problem**:
- Tidak ada deteksi fake GPS/mock location
- Karyawan bisa pakai GPS spoofing apps untuk absen dari mana saja

**Impact on Business**:
- Fraud risk - employees faking attendance location
- Company liability issues
- Trust issues dalam sistem

**Solution Options**:
1. **Client-side**: Detect mock location flags (Android/iOS)
2. **Server-side**: IP geolocation vs GPS coordinates mismatch
3. **Behavioral**: Velocity checks (impossible travel detection)
4. **Device attestation**: Google SafetyNet / Apple DeviceCheck

**Acceptance Criteria**:
- [ ] Detect mock location apps (mobile)
- [ ] Flag suspicious patterns (IP vs GPS mismatch)
- [ ] Velocity checks (did user teleport?)
- [ ] Admin dashboard untuk flagged attendance
- [ ] Manual review workflow

---

### 6. Liveness Check pada Foto Selfie
**Status**: ❌ NOT IMPLEMENTED  
**Priority**: P1 - HIGH  
**Effort**: 3-5 days

**Problem**:
- Foto selfie bisa upload gambar statis dari galeri
- Tidak ada verifikasi wajah real-time
- Bisa pakai foto orang lain

**Impact on Business**:
- Fraud risk - proxy attendance
- Face photos not trustworthy
- Legal issues jika ada dispute

**Solution Options**:
1. **Basic**: Force camera capture (disable gallery upload)
2. **Medium**: Random gesture challenges (smile, blink, turn)
3. **Advanced**: Face liveness detection API (AWS Rekognition, Azure Face)
4. **Enterprise**: Face matching with stored descriptor

**Acceptance Criteria**:
- [ ] Force camera capture only (no gallery)
- [ ] Detect photo of photo
- [ ] Optional: Random gesture challenge
- [ ] Optional: Face matching dengan enrolled face
- [ ] Store face descriptor untuk future verification

---

### 7. WFH GPS Bypass Logic
**Status**: ⚠️ UNCLEAR  
**Priority**: P2 - MEDIUM  
**Effort**: 1-2 days

**Problem**:
- Tidak jelas apakah WFH/remote work tetap require GPS validation
- Kalau ya → karyawan WFH tidak bisa absen

**Impact on Business**:
- WFH employees cannot check-in
- Confusion about remote work policy

**Solution Required**:
```typescript
// Check if user has approved WFH for today
if (hasApprovedWFH(userId, today)) {
  // Skip GPS validation
  return { valid: true, mode: 'wfh' };
}

// Otherwise, validate GPS normally
validateOfficeRadius(coordinates);
```

**Acceptance Criteria**:
- [ ] WFH status automatically detected dari approved leave
- [ ] GPS validation skipped untuk WFH days
- [ ] Still capture GPS (for audit) but tidak validate radius
- [ ] Clear indication di UI: "WFH Mode - Location not validated"

---

### 8. Admin Manual Override
**Status**: ❌ NOT IMPLEMENTED  
**Priority**: P2 - MEDIUM  
**Effort**: 2-3 days

**Problem**:
- Admin tidak bisa manual edit/create attendance records
- Presensi rusak/emergency situations tidak ada recourse

**Impact on Business**:
- Cannot handle edge cases
- Manual database edits (risky)
- Poor admin UX

**Solution Required**:
```typescript
PATCH /api/admin/attendance/[id]  // Edit existing
POST  /api/admin/attendance/manual // Create manual entry
```

**Acceptance Criteria**:
- [ ] Admin can manually create attendance record
- [ ] Admin can edit existing records (check-in/out times, status)
- [ ] Require reason/note untuk setiap manual action
- [ ] Full audit log (who, when, what changed)
- [ ] Employee notification on manual changes

---

## 🟡 FUNCTIONAL - UX & Completeness

### 9-15. Additional Gaps

See `DOKUMENTASI_LENGKAP.md` Section 13 untuk detail lengkap:

9. **Overnight Shift Handling** - Date key & calculation untuk shift lintas midnight
10. **Early Checkout Status** - Status "pulang_cepat" belum ada
11. **Automated Reminders** - No reminder untuk check-in/out
12. **Auto-detect Overtime** - Overtime tidak auto-detect dari checkout
13. **Monthly Calendar View** - Export ada tapi UI calendar belum
14. **Audit Trail** - No log untuk attendance changes
15. **Offline Support** - No queue untuk poor signal areas

---

## Implementation Priority Matrix

| Gap | Priority | Effort | Business Impact | Recommended Timeline |
|-----|----------|--------|-----------------|----------------------|
| 1. Auto-mark Absent | P0 | Medium | Critical | Week 1 |
| 2. Shift Assignment | P0 | High | Critical | Week 1-2 |
| 3. Correction Flow | P0 | High | Critical | Week 2-3 |
| 4. Auto-create Leave | P1 | Medium | High | Week 2 |
| 5. Mock GPS | P1 | High | High | Week 3-4 |
| 6. Liveness Check | P1 | Medium | High | Week 4 |
| 7. WFH Bypass | P2 | Low | Medium | Week 2 |
| 8. Admin Override | P2 | Medium | Medium | Week 3 |
| 9-15. Others | P3 | Varies | Low-Medium | Post-MVP |

**Total Effort**: ~6-8 weeks untuk fix semua P0-P2 issues

---

## Deployment Readiness Checklist

### Before Production
- [ ] ✅ All P0 items implemented & tested
- [ ] ✅ All P1 items implemented & tested
- [ ] ✅ Security audit passed
- [ ] ✅ Load testing completed
- [ ] ✅ Backup & disaster recovery plan
- [ ] ✅ Monitoring & alerting setup
- [ ] ⚠️ P2 items evaluated (acceptable risk?)

### Minimum Viable Product (MVP)
Can deploy with:
- ✅ Items 1-4 (P0) - MUST HAVE
- ✅ Item 7 (WFH bypass) - MUST HAVE
- ⚠️ Items 5-6 (Security) - HIGH RISK without these
- ⚠️ Item 8 (Admin override) - Workaround possible

**Recommended**: Fix ALL P0-P1 before production launch.

---

## Risk Assessment

### If Deployed Without Fixes

| Gap Not Fixed | Risk Level | Potential Issues |
|---------------|------------|------------------|
| 1. Auto-mark Absent | 🔴 HIGH | Inaccurate payroll, compliance issues |
| 2. Shift Assignment | 🔴 HIGH | Cannot support shift work, wrong late detection |
| 3. Correction Flow | 🟠 MEDIUM | Employee dissatisfaction, manual work |
| 4. Auto-create Leave | 🟠 MEDIUM | Incomplete records, payroll errors |
| 5. Mock GPS | 🟠 MEDIUM | Fraud, fake attendance |
| 6. Liveness Check | 🟡 LOW-MEDIUM | Proxy attendance possible |
| 7. WFH Bypass | 🔴 HIGH | WFH employees cannot use system |
| 8. Admin Override | 🟡 LOW | Limited flexibility, poor UX |

---

## Action Items

### Immediate (This Week)
1. ✅ Document all gaps (DONE - this document)
2. 🔲 Prioritize fixes with product team
3. 🔲 Assign development tasks
4. 🔲 Create detailed technical specs

### Short-term (Week 1-2)
1. 🔲 Implement auto-mark absent cron
2. 🔲 Implement shift assignment system
3. 🔲 Fix WFH GPS bypass logic
4. 🔲 Fix auto-create leave attendance

### Medium-term (Week 3-4)
1. 🔲 Implement correction flow
2. 🔲 Implement mock GPS detection
3. 🔲 Implement liveness check
4. 🔲 Implement admin manual override

### Testing & QA (Week 5-6)
1. 🔲 Integration testing
2. 🔲 Security testing
3. 🔲 User acceptance testing (UAT)
4. 🔲 Load testing
5. 🔲 Fix bugs & issues

### Pre-Launch (Week 7-8)
1. 🔲 Final security audit
2. 🔲 Performance optimization
3. 🔲 Documentation update
4. 🔲 Training materials
5. 🔲 Staging deployment
6. 🔲 Production deployment

---

**For detailed technical solutions, see**: `DOKUMENTASI_LENGKAP.md` - Section 13

**Document Owner**: Development Team  
**Review Frequency**: Weekly until all P0-P1 items resolved
