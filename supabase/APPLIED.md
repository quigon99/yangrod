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
| `20261202000000_init.sql` | 2 ธ.ค. 2026 14:28 น. (เวลาไทย) | Claude Code ผ่าน Supabase MCP `apply_migration` (เจ้าของอนุญาต) — version ในฐานข้อมูล `20261202072825` ชื่อ `init` | สำเร็จ · ตรวจจากฐานข้อมูลจริง: SQL ที่รันตรงกับไฟล์ (MD5), 12 ตาราง, RLS เปิดครบ 12, policy 27, trigger `on_auth_user_created` เปิดอยู่ · สิทธิ์ตารางขาด → แก้แล้วในไฟล์ถัดไป |
| `20261202080000_grants_private_helpers.sql` | 2 ธ.ค. 2026 14:33 น. (เวลาไทย) | Claude Code ผ่าน Supabase MCP `apply_migration` (เจ้าของอนุมัติ) — version ในฐานข้อมูล `20261202073352` ชื่อ `grants_private_helpers` | สำเร็จ · ตรวจจากฐานข้อมูลจริง: SQL ตรงกับไฟล์ (MD5), สิทธิ์ตรงตามที่ตั้งใจ (ดูด้านล่าง) · ⚠️ ยังไม่ได้ทดสอบเขียนข้อมูลจริง |

**ผลตรวจหลังรัน `20261202000000_init.sql`**
- จำนวน policy: profiles 2 · gangs 4 · gang_members 2 · checkins 4 · cards 3 · posts 3 · reactions 3 · xp_events 1 · badges 1 · reports 2 · hidden_posts 1 · blocks 1
- `anon` ไม่มีสิทธิ์ตาราง (SELECT/INSERT/UPDATE/DELETE/TRUNCATE) หรือเรียกฟังก์ชันใน public เลย
- ⚠️ default privileges ของโปรเจกต์จริงไม่ให้ SELECT/INSERT/UPDATE/DELETE บนตารางใหม่ (PGlite ใน `check-rls.mjs` จำลองว่าให้ทั้งหมด เทสต์จึงผ่าน) → `authenticated` มีแค่ UPDATE รายคอลัมน์ + TRUNCATE ที่ไม่ควรมี และ `service_role` ไม่มีสิทธิ์อ่าน/เขียนตารางหรือเรียกฟังก์ชัน → แก้แล้วใน `20261202080000_grants_private_helpers.sql`
- Security advisors: WARN 4 รายการ (`security definer` ที่ `authenticated` เรียกได้): `is_gang_member`, `is_blocked_with`, `shares_gang_with`, `join_gang_by_code` — ตั้งใจให้เรียกได้
- ยังไม่ได้ทดสอบสมัครจริง (ไม่มีผู้ใช้ใน `auth.users` ก่อนรัน)

**ผลตรวจหลังรัน `20261202080000_grants_private_helpers.sql`**
- `authenticated`: SELECT ครบ 12 ตาราง, INSERT/UPDATE เฉพาะคอลัมน์ที่กำหนด, DELETE เฉพาะ 8 ตารางที่ใช้ · ไม่มี TRUNCATE/REFERENCES/TRIGGER/MAINTAIN
- `anon`: ไม่มีสิทธิ์ตาราง/คอลัมน์/ฟังก์ชันเลย · เรียก REST จริงด้วย publishable key แบบไม่ล็อกอิน → profiles ได้ 401 permission denied, `/rpc/is_gang_member` และ `/rpc/is_blocked_with` ได้ 404, schema private ได้ 406 (API เปิดแค่ public, graphql_public)
- `private`: `is_gang_member`, `is_blocked_with`, `shares_gang_with` (anon เรียกไม่ได้) · policy 9 ตัวอ้าง private ครบ · RLS เปิดครบ 12, policy 27 เท่าเดิม
- Security advisors: เหลือ WARN 1 (`join_gang_by_code` — ตั้งใจ แอปเรียกตรง)
- `service_role`: ได้เท่าที่ใช้ (TRUNCATE เดิมยังอยู่ — ไม่อยู่ในขอบเขตที่อนุมัติ)
- พฤติกรรมอ่าน/เขียนตาม RLS ทดสอบใน PGlite ที่จำลองสิทธิ์แบบของจริง (`npm run test:db` ALL PASSED) · **ยังไม่ได้ทดสอบเขียนบนฐานข้อมูลจริง** (คำสั่งทดสอบแบบ rollback ถูกปฏิเสธ ไม่ได้รัน) · `auth.users` และ `profiles` ยังว่าง

**ทดสอบ Apple login บน iPhone (Expo Go) 2 ธ.ค. 2026 14:39 น.**
- เจ้าของล็อกอินสำเร็จ · ตรวจจากฐานข้อมูลจริง: `auth.users` 1, identity แบบ apple 1, `profiles` 1 (trigger สร้างแถวให้ ไม่มีผู้ใช้ที่ขาดโปรไฟล์), มีชื่อแล้ว, ค่าเริ่มต้นถูก (Lv.1, XP 0, ไม่ใช่ Pro)
- แอปอ่านโปรไฟล์ตัวเองได้ (ล็อกอินจะไม่ผ่านถ้าอ่านไม่ได้) · `consent_at` ยังว่าง เพราะแอปยังเก็บการยินยอมในเครื่อง → M3-3
- ยังไม่ได้ทดสอบบนของจริง: แก๊ง, เช็กอิน, การ์ด, โพสต์, บล็อก
