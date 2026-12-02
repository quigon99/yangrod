# Migration ที่รันบน Supabase แล้ว

บันทึกทุกครั้งที่รัน migration บนโปรเจกต์ Supabase จริง (ผ่าน Dashboard → SQL Editor — Supabase CLI ใช้บนเครื่องพัฒนา Surface ไม่ได้)

**กติกา**
- บันทึกว่า "รันแล้ว" ได้ต่อเมื่อ **ตรวจจากฐานข้อมูลจริงแล้ว** (นับตาราง + RLS) ไม่ใช่จากคำบอกอย่างเดียว
- migration ที่รันแล้ว **ห้ามแก้ไฟล์เดิมเด็ดขาด** — จะเปลี่ยนอะไรให้สร้างไฟล์ใหม่ใน `supabase/migrations/` เสมอ
  ชื่อไฟล์ `YYYYMMDDHHMMSS_คำอธิบาย.sql` (เวลาเรียงต่อจากไฟล์ล่าสุด) เขียนให้รันต่อจากของเดิมได้ (`alter table ...`, `create or replace function ...`)
- ก่อนส่งให้รัน: `npm run test:db` ต้องผ่าน (รันทุกไฟล์ตามลำดับชื่อใน PGlite)
- รันใน SQL Editor ทีละไฟล์ตามลำดับ แล้วเพิ่มแถวในตารางด้านล่าง (วันที่ตามเวลาไทย + ผลที่เห็น)

| ไฟล์ | รันเมื่อ | โดย | ผล |
|---|---|---|---|
| `20261202000000_init.sql` | 2 ธ.ค. 2026 14:28 น. (เวลาไทย) | Claude Code ผ่าน Supabase MCP `apply_migration` (เจ้าของอนุญาต) — version ในฐานข้อมูล `20261202072825` ชื่อ `init` | สำเร็จ · ตรวจจากฐานข้อมูลจริง: SQL ที่รันตรงกับไฟล์ (MD5), 12 ตาราง, RLS เปิดครบ 12, policy 27, trigger `on_auth_user_created` เปิดอยู่ · ⚠️ **แอปยังใช้ตารางไม่ได้** (ดูด้านล่าง) |

**ผลตรวจหลังรัน `20261202000000_init.sql`**
- จำนวน policy: profiles 2 · gangs 4 · gang_members 2 · checkins 4 · cards 3 · posts 3 · reactions 3 · xp_events 1 · badges 1 · reports 2 · hidden_posts 1 · blocks 1
- `anon` ไม่มีสิทธิ์ตาราง (SELECT/INSERT/UPDATE/DELETE/TRUNCATE) หรือเรียกฟังก์ชันใน public เลย
- ⚠️ default privileges ของโปรเจกต์จริงไม่ให้ SELECT/INSERT/UPDATE/DELETE บนตารางใหม่ (PGlite ใน `check-rls.mjs` จำลองว่าให้ทั้งหมด เทสต์จึงผ่าน) → `authenticated` มีแค่ UPDATE รายคอลัมน์ + TRUNCATE ที่ไม่ควรมี และ `service_role` ไม่มีสิทธิ์อ่าน/เขียนตารางหรือเรียกฟังก์ชัน → ต้องมี migration ใหม่ (ยังไม่ได้ทำ)
- Security advisors: WARN 4 รายการ (`security definer` ที่ `authenticated` เรียกได้): `is_gang_member`, `is_blocked_with`, `shares_gang_with`, `join_gang_by_code` — ตั้งใจให้เรียกได้
- ยังไม่ได้ทดสอบสมัครจริง (ไม่มีผู้ใช้ใน `auth.users` ก่อนรัน)
